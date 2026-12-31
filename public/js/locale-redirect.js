;(function () {
  const DEFAULT_LOCALE = 'zh-cn'
  const LOCALE_COOKIE = 'blog_locale'
  const GEO_LOCALE_COOKIE = 'blog_geo_locale'
  const STORAGE_KEY = 'blog_locale'
  const SESSION_CHECKED_KEY = 'blog_locale_checked'
  const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

  const BOT_UA_REGEX =
    /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|twitterbot|linkedinbot|embedly|quora|pinterest|slackbot|telegrambot|whatsapp|discordbot|applebot|baiduspider|yandex|duckduckbot|ia_archiver|curl|wget|rss|feed|lighthouse|pagespeed|headlesschrome/i
  const BYPASS_PREFIX_REGEX = /^\/(?:api|_astro|pagefind|fonts|js|rss|_vercel|\.well-known)(?:\/|$)/i
  const BYPASS_EXT_REGEX =
    /\.(?:xml|txt|ico|png|svg|webp|jpe?g|gif|avif|woff2?|ttf|otf|eot|css|mjs|cjs|map|json|webmanifest|xsl|pdf|zip|mp4|webm|mp3|wav)$/i
  const PREFIXED_LOCALE_PATH_REGEX = /^\/(?:en|zh-tw)(?:\/|$)/i

  function normalizeLocale(value) {
    if (typeof value !== 'string') return null
    const normalized = value.trim().toLowerCase()
    return normalized === 'zh-cn' || normalized === 'zh-tw' || normalized === 'en' ? normalized : null
  }

  function getCookie(name) {
    let cookieString = ''
    try {
      cookieString = document.cookie || ''
    } catch {
      return null
    }
    if (!cookieString) return null

    const segments = cookieString.split(';')
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i]
      const eqIndex = segment.indexOf('=')
      if (eqIndex === -1) continue

      const key = segment.slice(0, eqIndex).trim()
      if (key !== name) continue

      const rawValue = segment.slice(eqIndex + 1).trim()
      try {
        return decodeURIComponent(rawValue)
      } catch {
        return rawValue
      }
    }
    return null
  }

  function setLocaleCookie(locale) {
    try {
      document.cookie = LOCALE_COOKIE + '=' + encodeURIComponent(locale) + '; Path=/; Max-Age=' + COOKIE_MAX_AGE + '; SameSite=Lax'
    } catch {
      // Ignore cookie write failures in restricted contexts
    }
  }

  function clearLocaleCookie() {
    try {
      document.cookie = LOCALE_COOKIE + '=; Path=/; Max-Age=0; SameSite=Lax'
    } catch {
      // Ignore cookie write failures in restricted contexts
    }
  }

  function safeGetLocalStorage(key) {
    try {
      return window.localStorage.getItem(key)
    } catch {
      return null
    }
  }

  function safeSetLocalStorage(key, value) {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      // Ignore storage write failures in private/sandboxed mode
    }
  }

  function safeRemoveLocalStorage(key) {
    try {
      window.localStorage.removeItem(key)
    } catch {
      // Ignore storage removal failures
    }
  }

  function safeGetSessionStorage(key) {
    try {
      return window.sessionStorage.getItem(key)
    } catch {
      return null
    }
  }

  function safeSetSessionStorage(key, value) {
    try {
      window.sessionStorage.setItem(key, value)
    } catch {
      // Ignore sessionStorage failures
    }
  }

  // Bidirectional sync between localStorage('blog_locale') and blog_locale cookie
  function syncSavedLocale() {
    const lsLocale = normalizeLocale(safeGetLocalStorage(STORAGE_KEY))
    const cookieLocale = normalizeLocale(getCookie(LOCALE_COOKIE))

    if (lsLocale) {
      if (cookieLocale !== lsLocale) {
        setLocaleCookie(lsLocale)
      }
      return lsLocale
    }

    if (cookieLocale) {
      safeSetLocalStorage(STORAGE_KEY, cookieLocale)
      return cookieLocale
    }

    return null
  }

  function getGeoLocale() {
    return normalizeLocale(getCookie(GEO_LOCALE_COOKIE))
  }

  function matchLanguageTag(rawTag, geoLocale) {
    if (typeof rawTag !== 'string') return null
    const normalized = rawTag.trim().toLowerCase().replace(/_/g, '-')
    if (!normalized || normalized === '*') return null

    const subtags = normalized.split('-').filter(Boolean)
    const primary = subtags[0]

    if (primary === 'zh') {
      if (subtags.indexOf('hant') !== -1 || subtags.indexOf('cht') !== -1) return 'zh-tw'
      if (subtags.indexOf('hans') !== -1 || subtags.indexOf('chs') !== -1) return 'zh-cn'
      if (subtags.indexOf('tw') !== -1 || subtags.indexOf('hk') !== -1 || subtags.indexOf('mo') !== -1) return 'zh-tw'
      if (subtags.indexOf('cn') !== -1 || subtags.indexOf('sg') !== -1 || subtags.indexOf('my') !== -1) return 'zh-cn'
      return geoLocale === 'zh-tw' ? 'zh-tw' : 'zh-cn'
    }

    if (primary === 'en') {
      return 'en'
    }

    return null
  }

  function getBrowserLanguages() {
    if (typeof navigator === 'undefined') return []
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      return navigator.languages
    }
    return navigator.language ? [navigator.language] : []
  }

  function resolveTargetLocale(savedLocale) {
    // Tier 1: Saved visitor preference
    if (savedLocale) return savedLocale

    const geoLocale = getGeoLocale()

    // Tier 2: Browser language preference
    const browserLanguages = getBrowserLanguages()
    for (let i = 0; i < browserLanguages.length; i++) {
      const matched = matchLanguageTag(browserLanguages[i], geoLocale)
      if (matched) return matched
    }

    // Tier 3: Geo-IP hint cookie fallback (defaults to 'en' if unknown)
    return geoLocale || 'en'
  }

  function isSameOriginReferrer() {
    if (!document.referrer) return false
    try {
      return new URL(document.referrer).origin === window.location.origin
    } catch {
      return false
    }
  }

  function setStoredLocale(locale) {
    const normalized = normalizeLocale(locale)
    if (!normalized) return
    safeSetLocalStorage(STORAGE_KEY, normalized)
    setLocaleCookie(normalized)
    safeSetSessionStorage(SESSION_CHECKED_KEY, '1')
  }

  function clearStoredLocale() {
    safeRemoveLocalStorage(STORAGE_KEY)
    clearLocaleCookie()
  }

  const savedLocale = syncSavedLocale()

  window.__locale = {
    getStoredLocale: syncSavedLocale,
    setStoredLocale,
    clearStoredLocale,
    getGeoLocale,
    resolveTargetLocale: function () {
      return resolveTargetLocale(syncSavedLocale())
    },
  }

  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY) {
      const updated = normalizeLocale(event.newValue)
      if (updated) {
        setLocaleCookie(updated)
      } else {
        clearLocaleCookie()
      }
    }
  })

  // Never redirect bots/crawlers (including JS-rendering search crawlers)
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  if (ua && BOT_UA_REGEX.test(ua)) return

  const pathname = (window.location.pathname || '/').replace(/^\/+/, '/') || '/'

  // Skip static assets, APIs, and direct localized URLs (/en/... or /zh-tw/...)
  if (BYPASS_PREFIX_REGEX.test(pathname) || BYPASS_EXT_REGEX.test(pathname)) return
  if (PREFIXED_LOCALE_PATH_REGEX.test(pathname)) return

  // Anti-loop guard: check at most once per tab session
  if (safeGetSessionStorage(SESSION_CHECKED_KEY)) return
  safeSetSessionStorage(SESSION_CHECKED_KEY, '1')

  // Do not bounce internal navigations or explicit zh-cn preference
  if (savedLocale === DEFAULT_LOCALE || isSameOriginReferrer()) return

  const targetLocale = resolveTargetLocale(savedLocale)
  if (!targetLocale || targetLocale === DEFAULT_LOCALE) return

  const localizedPath = pathname === '/' ? '/' + targetLocale : '/' + targetLocale + pathname
  window.location.replace(localizedPath + window.location.search + window.location.hash)
})()
