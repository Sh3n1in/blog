export const LOCALES = ['zh-cn', 'zh-tw', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'zh-cn'

/** 非默认语言（需要 URL 前缀） */
export const PREFIXED_LOCALES = LOCALES.filter((l) => l !== DEFAULT_LOCALE) as Exclude<Locale, 'zh-cn'>[]

export interface LocaleMeta {
  /** <html lang> / hreflang */
  htmlLang: string
  /** og:locale */
  ogLocale: string
  /** 语言切换器中的完整名称 */
  label: string
  /** 语言切换器中的简称 */
  short: string
  /** URL 前缀，默认语言为空 */
  prefix: string
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  'zh-cn': { htmlLang: 'zh-CN', ogLocale: 'zh_CN', label: '简体中文', short: '简', prefix: '' },
  'zh-tw': { htmlLang: 'zh-TW', ogLocale: 'zh_TW', label: '繁體中文', short: '繁', prefix: '/zh-tw' },
  en: { htmlLang: 'en', ogLocale: 'en_US', label: 'English', short: 'EN', prefix: '/en' },
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** 根据路径判断当前语言 */
export function getLocaleFromPath(pathname: string): Locale {
  const seg = pathname.split('/').filter(Boolean)[0]?.toLowerCase()
  if (seg === 'en') return 'en'
  if (seg === 'zh-tw') return 'zh-tw'
  return DEFAULT_LOCALE
}

export function getLocaleFromUrl(url: URL): Locale {
  return getLocaleFromPath(url.pathname)
}

/** 去掉路径上的语言前缀，返回默认语言下的路径（始终以 / 开头） */
export function stripLocale(pathname: string): string {
  const stripped = pathname.replace(/^\/(en|zh-tw)(?=\/|$)/i, '')
  return stripped === '' ? '/' : stripped
}

/** 将默认语言路径转换为指定语言路径 */
export function localizePath(path: string, locale: Locale): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  const base = stripLocale(clean)
  const prefix = LOCALE_META[locale].prefix
  if (!prefix) return base
  return base === '/' ? prefix : `${prefix}${base}`
}

/** 当前页面在其他语言下的对应路径 */
export function getAlternatePaths(pathname: string): Record<Locale, string> {
  const base = stripLocale(pathname)
  return Object.fromEntries(LOCALES.map((l) => [l, localizePath(base, l)])) as Record<Locale, string>
}

const DATE_LOCALES: Record<Locale, string> = {
  'zh-cn': 'zh-CN',
  'zh-tw': 'zh-TW',
  en: 'en-US',
}

export type LocalDateStyle = 'long' | 'short' | 'dot'

export function formatLocalDate(date: Date, locale: Locale, style: LocalDateStyle = 'long'): string {
  if (style === 'dot') {
    const y = date.getUTCFullYear()
    const m = String(date.getUTCMonth() + 1).padStart(2, '0')
    const d = String(date.getUTCDate()).padStart(2, '0')
    return `${y}.${m}.${d}`
  }
  return date.toLocaleDateString(DATE_LOCALES[locale], {
    year: 'numeric',
    month: style === 'short' ? 'short' : 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
