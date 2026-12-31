import { defineMiddleware } from 'astro:middleware'
import { toTraditional } from '~/i18n/opencc'

/**
 * 繁体中文页面：在渲染输出（含构建期预渲染）阶段，
 * 将 /zh-tw/ 下所有 HTML 与 RSS/Atom XML 由简体统一转换为繁体（台湾用词）。
 * 开发模式与生产构建行为一致。
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next()
  const { pathname } = context.url
  if (!/^\/zh-tw(\/|$)/i.test(pathname)) return response

  const contentType = response.headers.get('content-type') || ''
  const isHtml = contentType.includes('text/html')
  const isXml = /xml/.test(contentType) || /\.xml$/i.test(pathname)
  if (!isHtml && !isXml) return response

  const body = await response.text()
  const headers = new Headers(response.headers)
  headers.delete('content-length')
  return new Response(toTraditional(body), {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
})
