import type { APIRoute } from 'astro'
import { PREFIXED_LOCALES, isLocale, type Locale } from '~/i18n'
import { generateAtom10 } from '~/lib/feed'

export function getStaticPaths() {
  return PREFIXED_LOCALES.map((lang) => ({
    params: { lang },
    props: { locale: lang as Locale },
  }))
}

export const GET: APIRoute = async ({ params, props }) => {
  const locale: Locale = (props?.locale as Locale) || (isLocale(params.lang) ? params.lang : 'zh-cn')
  const atomContent = await generateAtom10(locale)
  return new Response(atomContent, {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
  })
}
