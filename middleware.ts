import { geolocation, next } from '@vercel/functions'

export type Locale = 'zh-cn' | 'zh-tw' | 'en'

const DEFAULT_LOCALE: Locale = 'zh-cn'
const LOCALE_COOKIE = 'blog_locale'
const GEO_LOCALE_COOKIE = 'blog_geo_locale'

const TRADITIONAL_CHINESE_COUNTRIES = new Set(['TW', 'HK', 'MO'])
const SIMPLIFIED_CHINESE_COUNTRIES = new Set(['CN', 'SG'])

const BOT_UA_REGEX =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|twitterbot|linkedinbot|embedly|quora|pinterest|slackbot|telegrambot|whatsapp|discordbot|applebot|baiduspider|yandex|duckduckbot|ia_archiver|curl|wget|rss|feed|lighthouse|pagespeed|headlesschrome/i

const BYPASS_PREFIX_REGEX = /^\/(?:api|_astro|pagefind|fonts|js|rss|_vercel|\.well-known)(?:\/|$)/i
const BYPASS_EXT_REGEX =
  /\.(?:xml|txt|ico|png|svg|webp|jpe?g|gif|avif|woff2?|ttf|otf|eot|css|mjs|cjs|map|json|webmanifest|xsl|pdf|zip|mp4|webm|mp3|wav)$/i
const ROOT_ASSET_OR_VERIFY_REGEX = /^\/(?:[^/]+\.js|google[\w-]+\.html|baidu_verify_[\w.-]+)$/i
const PREFIXED_LOCALE_PATH_REGEX = /^\/(?:en|zh-tw)(?:\/|$)/i

export function normalizeLocale(value: string | null | undefined): Locale | null {
  if (!value) return null
  const normalized = value.trim().toLowerCase()
  if (normalized === 'zh-cn' || normalized === 'zh-tw' || normalized === 'en') {
    return normalized
  }
  return null
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {}
  if (!cookieHeader) return cookies

  for (const segment of cookieHeader.split(';')) {
    const eqIndex = segment.indexOf('=')
    if (eqIndex === -1) continue

    const name = segment.slice(0, eqIndex).trim()
    if (!name || name in cookies) continue

    const rawValue = segment.slice(eqIndex + 1).trim()
    try {
      cookies[name] = decodeURIComponent(rawValue)
    } catch {
      cookies[name] = rawValue
    }
  }

  return cookies
}

export function getCountryCode(request: Request): string | undefined {
  let rawCountry: string | undefined
  try {
    rawCountry = geolocation(request).country
  } catch {
    rawCountry = undefined
  }

  const candidate = (rawCountry || request.headers.get('x-vercel-ip-country') || request.headers.get('cf-ipcountry') || '')
    .trim()
    .toUpperCase()

  if (!/^[A-Z]{2}$/.test(candidate) || candidate === 'XX' || candidate === 'T1') {
    return undefined
  }
  return candidate
}

export function resolveGeoLocale(country: string | undefined): Locale {
  if (!country) return 'en'
  const upper = country.trim().toUpperCase()
  if (TRADITIONAL_CHINESE_COUNTRIES.has(upper)) return 'zh-tw'
  if (SIMPLIFIED_CHINESE_COUNTRIES.has(upper)) return 'zh-cn'
  return 'en'
}

export function matchLanguageTag(rawTag: string, geoLocale: Locale): Locale | null {
  const normalized = rawTag.trim().toLowerCase().replace(/_/g, '-')
  if (!normalized || normalized === '*') return null

  const subtags = normalized.split('-').filter(Boolean)
  const primary = subtags[0]

  if (primary === 'zh') {
    if (subtags.includes('hant') || subtags.includes('cht')) return 'zh-tw'
    if (subtags.includes('hans') || subtags.includes('chs')) return 'zh-cn'
    if (subtags.includes('tw') || subtags.includes('hk') || subtags.includes('mo')) return 'zh-tw'
    if (subtags.includes('cn') || subtags.includes('sg') || subtags.includes('my')) return 'zh-cn'
    return geoLocale === 'zh-tw' ? 'zh-tw' : 'zh-cn'
  }

  if (primary === 'en') {
    return 'en'
  }

  return null
}

export function parseAcceptLanguage(header: string | null): string[] {
  if (!header) return []

  const parsed: Array<{ tag: string; q: number; index: number }> = []
  const parts = header.split(',')

  for (let i = 0; i < parts.length; i++) {
    const tokens = parts[i].split(';')
    const tag = tokens[0]?.trim()
    if (!tag) continue

    let q = 1
    for (let j = 1; j < tokens.length; j++) {
      const param = tokens[j].trim().toLowerCase()
      if (param.startsWith('q=')) {
        const value = Number.parseFloat(param.slice(2))
        q = Number.isFinite(value) ? value : 0
        break
      }
    }

    if (q <= 0) continue
    parsed.push({ tag, q: Math.min(q, 1), index: i })
  }

  parsed.sort((a, b) => b.q - a.q || a.index - b.index)
  return parsed.map((entry) => entry.tag)
}

export function resolvePreferredLocale(options: { savedLocale: Locale | null; acceptLanguage: string | null; geoLocale: Locale }): Locale {
  // Tier 1: Saved visitor preference cookie
  if (options.savedLocale) {
    return options.savedLocale
  }

  // Tier 2: Browser Accept-Language preference
  const tags = parseAcceptLanguage(options.acceptLanguage)
  for (const tag of tags) {
    const matched = matchLanguageTag(tag, options.geoLocale)
    if (matched) return matched
  }

  // Tier 3: Geo-IP country fallback
  return options.geoLocale
}

export function isBotUserAgent(userAgent: string | null): boolean {
  return Boolean(userAgent && BOT_UA_REGEX.test(userAgent))
}

export function shouldBypassPath(pathname: string): boolean {
  return BYPASS_PREFIX_REGEX.test(pathname) || BYPASS_EXT_REGEX.test(pathname) || ROOT_ASSET_OR_VERIFY_REGEX.test(pathname)
}

function isNonHtmlAccept(accept: string | null): boolean {
  if (!accept) return false
  const lower = accept.toLowerCase()
  if (lower.includes('text/html') || lower.includes('application/xhtml+xml') || lower.trim() === '*/*') {
    return false
  }
  return true
}

function isInternalNavigation(request: Request, requestUrl: URL): boolean {
  const referer = request.headers.get('referer')
  if (referer) {
    try {
      if (new URL(referer).origin === requestUrl.origin) {
        return true
      }
    } catch {
      // Ignore malformed Referer header
    }
  }

  const secFetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase()
  if (secFetchSite === 'same-origin') {
    return true
  }

  const purpose = (request.headers.get('sec-purpose') || request.headers.get('purpose') || '').toLowerCase()
  if (purpose.includes('prefetch') || request.headers.has('x-astro-prefetch')) {
    return true
  }

  return false
}

export default function middleware(request: Request): Response {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next()
  }

  const url = new URL(request.url)
  const normalizedPath = url.pathname.replace(/^\/+/, '/') || '/'

  if (shouldBypassPath(normalizedPath) || isNonHtmlAccept(request.headers.get('accept'))) {
    return next()
  }

  if (isBotUserAgent(request.headers.get('user-agent'))) {
    return next()
  }

  const geoLocale = resolveGeoLocale(getCountryCode(request))
  const geoCookie = `${GEO_LOCALE_COOKIE}=${geoLocale}; Path=/; SameSite=Lax`

  // Respect direct localized URLs (/en/... or /zh-tw/...) without redirecting away
  if (PREFIXED_LOCALE_PATH_REGEX.test(normalizedPath)) {
    return next({
      headers: {
        'Set-Cookie': geoCookie,
      },
    })
  }

  const cookies = parseCookies(request.headers.get('cookie'))
  const savedLocale = normalizeLocale(cookies[LOCALE_COOKIE])

  // Do not redirect if visitor explicitly chose zh-cn or navigated internally within the site
  if (savedLocale === DEFAULT_LOCALE || isInternalNavigation(request, url)) {
    return next({
      headers: {
        'Set-Cookie': geoCookie,
      },
    })
  }

  const targetLocale = resolvePreferredLocale({
    savedLocale,
    acceptLanguage: request.headers.get('accept-language'),
    geoLocale,
  })

  if (targetLocale === DEFAULT_LOCALE) {
    return next({
      headers: {
        'Set-Cookie': geoCookie,
      },
    })
  }

  const targetPath = normalizedPath === '/' ? `/${targetLocale}` : `/${targetLocale}${normalizedPath}`
  const targetUrl = new URL(`${targetPath}${url.search}`, url)

  if (targetUrl.origin !== url.origin) {
    return next({
      headers: {
        'Set-Cookie': geoCookie,
      },
    })
  }

  return new Response(null, {
    status: 302,
    headers: {
      'Location': targetUrl.toString(),
      'Vary': 'Accept-Language, Cookie, X-Vercel-IP-Country',
      'Cache-Control': 'private, no-store',
      'Set-Cookie': geoCookie,
    },
  })
}

export const config = {
  matcher: [
    '/((?!api(?:/|$)|_astro/|pagefind/|fonts/|js/|rss/|_vercel/|\\.well-known/|.*\\.(?:xml|txt|ico|png|svg|webp|jpe?g|gif|avif|woff2?|ttf|otf|eot|css|mjs|cjs|map|json|webmanifest|xsl|pdf|zip|mp4|webm|mp3|wav)$).*)',
  ],
}
