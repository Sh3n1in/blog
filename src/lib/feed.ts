import { SITE } from '~/config'
import { LOCALE_META, localizePath, t, type Locale } from '~/i18n'
import { toTraditional } from '~/i18n/opencc'
import { getAllPosts, type PostEntry } from '../lib/data'
import sanitizeHtml from 'sanitize-html'
import { createMarkdownProcessor } from '@astrojs/markdown-remark'
import { remarkPlugins, rehypePlugins } from '../../plugins'
import { getImage } from 'astro:assets'
import type { ImageMetadata } from 'astro'

// XML转义函数
export function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;')
}

// 去除 ANSI 颜色序列与非法 XML 控制字符
const ANSI_REGEX = /\u001B\[[0-?]*[ -/]*[@-~]/g
export function stripAnsi(text: string): string {
  return text.replace(ANSI_REGEX, '')
}
export function removeInvalidXmlChars(text: string): string {
  // 允许的 C0 控制符只有 \t \n \r，其他需要去掉
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
}

function localizeText(text: string, locale: Locale): string {
  return locale === 'zh-tw' ? toTraditional(text) : text
}

// 获取所有图片资源（含中英文文章目录）
const imageModules = import.meta.glob<{ default: ImageMetadata }>(
  ['/src/content/posts/**/assets/*.{jpeg,jpg,png,gif,webp,svg}', '/src/content/posts-en/**/assets/*.{jpeg,jpg,png,gif,webp,svg}'],
  {
    eager: true,
  }
)

// 清理HTML内容，回归markdown本质
function cleanHtmlForRSS(htmlContent: string): string {
  let cleaned = htmlContent

  // 1. 去掉标题中的锚点链接（包含h1-h6字样的）
  cleaned = cleaned.replace(/<(h[1-6])([^>]*)>(.*?)<a[^>]*href="#[^"]*"[^>]*>[^<]*<\/a><\/\1>/gi, '<$1$2>$3</$1>')

  // 2. 处理增强语法的链接，转换为普通链接（去掉图标）
  // :link[文本]{id=url} -> <a href="url">文本</a>
  cleaned = cleaned.replace(/:link\[([^\]]+)\]\{id=([^}]+)\}/g, '<a href="$2">$1</a>')

  // 3. 去掉所有icon.horse的图标
  cleaned = cleaned.replace(/<img[^>]*src="[^"]*icon\.horse[^"]*"[^>]*>/gi, '')

  // 4. 清理链接中多余的图标和空白
  cleaned = cleaned.replace(/<a([^>]*)>\s*<img[^>]*>\s*([^<]+)\s*<\/a>/gi, '<a$1>$2</a>')

  // 5. 处理figure中的双图片，只保留img-light或第一张
  cleaned = cleaned.replace(/<figure[^>]*>([\s\S]*?)<\/figure>/gi, (match, content) => {
    // 查找所有图片
    const imgMatches = content.match(/<img[^>]*>/g)
    if (imgMatches && imgMatches.length > 1) {
      // 优先选择img-light，否则选择第一张
      const lightImg = imgMatches.find((img: string) => img.includes('img-light'))
      const selectedImg = lightImg || imgMatches[0]

      // 提取figcaption
      const figcaptionMatch = content.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/)
      const figcaption = figcaptionMatch ? figcaptionMatch[0] : ''

      return `<figure>${selectedImg}${figcaption}</figure>`
    }
    return match
  })

  return cleaned
}

// 处理图片路径，将相对路径转换为 Astro 优化后的路径
async function processImagePaths(htmlContent: string, siteUrl: string, postId: string, collection: string): Promise<string> {
  const imgRegex = /<img([^>]+)src=['"]([^'"]+)['"]([^>]*)>/gi
  let processedContent = htmlContent

  const matches = Array.from(htmlContent.matchAll(imgRegex))
  const contentDir = collection === 'postsEn' ? 'posts-en' : 'posts'

  for (const match of matches) {
    const [fullMatch, beforeSrc, src, afterSrc] = match

    // 跳过已经是绝对路径的图片
    if (src.startsWith('http') || src.startsWith('//') || src.startsWith('/_astro/')) {
      continue
    }

    // 处理相对路径图片
    if (src.startsWith('assets/')) {
      const primaryImagePath = `/src/content/${contentDir}/${postId}/${src}`
      const fallbackImagePath = `/src/content/posts/${postId}/${src}`
      const resolvedPath = imageModules[primaryImagePath] ? primaryImagePath : fallbackImagePath
      const imageModule = imageModules[resolvedPath]

      if (imageModule && imageModule.default) {
        try {
          const optimizedImage = await getImage({ src: imageModule.default })
          const absoluteUrl = new URL(optimizedImage.src, siteUrl).toString()

          const newImgTag = `<img${beforeSrc}src="${absoluteUrl}"${afterSrc}>`
          processedContent = processedContent.replace(fullMatch, newImgTag)
        } catch (error) {
          console.warn(`Failed to process image: ${resolvedPath}`, error)
          const fallbackUrl = `${siteUrl}${resolvedPath}`
          const newImgTag = `<img${beforeSrc}src="${fallbackUrl}"${afterSrc}>`
          processedContent = processedContent.replace(fullMatch, newImgTag)
        }
      }
    }
  }

  return processedContent
}

// 添加封面图到文章开头
async function addCoverImage(post: PostEntry, siteUrl: string, locale: Locale): Promise<string> {
  if (!post.data.cover) {
    return ''
  }

  try {
    if (post.data.cover && typeof post.data.cover === 'object' && post.data.cover.src) {
      const optimizedImage = await getImage({ src: post.data.cover })
      const absoluteUrl = new URL(optimizedImage.src, siteUrl).toString()
      const altTitle = escapeXml(localizeText(post.data.title, locale))
      const coverHtml = `<img src="${absoluteUrl}" alt="${altTitle}" style="width: 100%; height: auto; margin-bottom: 1em;" />`
      return coverHtml
    }
    return ''
  } catch (error) {
    console.warn(`Failed to process cover image:`, error)
    return ''
  }
}

interface ProcessedFeedPost {
  post: PostEntry
  title: string
  description: string
  author: string
  link: string
  htmlContent: string
}

// 共享的文章处理逻辑（按调用语言动态计算，不做顶层单语言缓存）
async function processPostsForFeed(locale: Locale): Promise<ProcessedFeedPost[]> {
  const siteUrl = SITE.website.replace(/\/$/, '')
  const posts = await getAllPosts(locale)

  // 创建与项目相同配置的 markdown 处理器
  const processor = await createMarkdownProcessor({
    remarkPlugins,
    rehypePlugins,
    syntaxHighlight: false, // 与 astro.config.ts 保持一致
  })

  // 处理所有文章（加密文章绝不渲染明文正文进 RSS/Atom）
  const processedPosts = await Promise.all(
    posts.map(async (post) => {
      const postUrl = `${siteUrl}${localizePath('/posts/' + post.id, locale)}`
      const localizedTitle = localizeText(post.data.title, locale)
      const localizedDesc = localizeText(post.data.description || '', locale)
      const localizedAuthor = localizeText(post.data.author || SITE.author, locale)

      if (post.data.encrypted) {
        const notice = localizeText(t(locale, 'encrypt.feedNotice'), locale)
        const sep = locale === 'en' ? ' ' : ''
        const protectedHtml = `<p>${escapeXml(notice)}${sep}<a href="${postUrl}">${escapeXml(localizedTitle)}</a></p>`
        return {
          post,
          title: localizedTitle,
          description: localizedDesc,
          author: localizedAuthor,
          link: postUrl,
          htmlContent: protectedHtml,
        }
      }

      if (!post.body) {
        return {
          post,
          title: localizedTitle,
          description: localizedDesc,
          author: localizedAuthor,
          link: postUrl,
          htmlContent: '',
        }
      }

      try {
        // 使用 Astro 的 markdown 处理器
        const result = await processor.render(post.body)

        // 净化 HTML 内容
        const rawHtml = removeInvalidXmlChars(stripAnsi(result.code))
        const sanitizedContent = sanitizeHtml(rawHtml, {
          allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'figure', 'figcaption']),
          allowedAttributes: {
            ...sanitizeHtml.defaults.allowedAttributes,
            a: ['href', 'target', 'rel'], // 允许链接属性
            img: ['src', 'alt', 'width', 'height', 'class', 'style'], // 允许图片属性
            figure: ['class'],
            figcaption: ['class'],
          },
        })

        // 清理HTML，回归markdown本质
        const cleanedContent = cleanHtmlForRSS(sanitizedContent)

        // 处理图片路径
        const processedContent = await processImagePaths(cleanedContent, siteUrl, post.id, post.collection)

        // 添加封面图
        const coverImage = await addCoverImage(post, siteUrl, locale)

        const htmlContent = coverImage + '\n' + processedContent

        return {
          post,
          title: localizedTitle,
          description: localizedDesc,
          author: localizedAuthor,
          link: postUrl,
          htmlContent,
        }
      } catch (error) {
        console.error(`Error processing post ${post.id}:`, error)
        return {
          post,
          title: localizedTitle,
          description: localizedDesc,
          author: localizedAuthor,
          link: postUrl,
          htmlContent: '',
        }
      }
    })
  )

  return processedPosts
}

export async function generateRSS20(locale: Locale = 'zh-cn'): Promise<string> {
  const siteUrl = SITE.website.replace(/\/$/, '')
  const title = SITE.title
  const description = localizeText(t(locale, 'site.description'), locale)
  const author = localizeText(SITE.author, locale)
  const lang = LOCALE_META[locale].htmlLang
  const channelLink = `${siteUrl}${LOCALE_META[locale].prefix}`
  const selfRssLink = `${siteUrl}${localizePath('/rss.xml', locale)}`
  const lastBuildDate = new Date().toISOString()

  const processedPosts = await processPostsForFeed(locale)

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/rss/rss-styles.xsl"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(title)}</title>
    <description>${escapeXml(description)}</description>
    <link>${channelLink}</link>
    <language>${lang}</language>
    <managingEditor>${escapeXml(author)}</managingEditor>
    <webMaster>${escapeXml(author)}</webMaster>
    <author>${escapeXml(author)}</author>
    <pubDate>${lastBuildDate}</pubDate>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <generator>Sh3nL1n&apos;s Blog</generator>
    <atom:link href="${selfRssLink}" rel="self" type="application/rss+xml" />
    ${processedPosts
      .map(
        ({ post, title: itemTitle, description: itemDesc, author: itemAuthor, link, htmlContent }) => `
    <item>
      <title>${escapeXml(itemTitle)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      <updated>${(post.data.updatedDate || post.data.pubDate).toISOString()}</updated>
      <pubDate>${post.data.pubDate.toISOString()}</pubDate>
      <description><![CDATA[${itemDesc}]]></description>
      <content:encoded><![CDATA[${htmlContent}]]></content:encoded>
      <author>${escapeXml(itemAuthor)}</author>
      ${post.data.tags ? post.data.tags.map((tag) => `<category>${escapeXml(tag)}</category>`).join('') : ''}
    </item>`
      )
      .join('')}
  </channel>
</rss>`
}

export async function generateAtom10(locale: Locale = 'zh-cn'): Promise<string> {
  const siteUrl = SITE.website.replace(/\/$/, '')
  const title = SITE.title
  const description = localizeText(t(locale, 'site.description'), locale)
  const author = localizeText(SITE.author, locale)
  const lang = LOCALE_META[locale].htmlLang
  const homeLink = `${siteUrl}${LOCALE_META[locale].prefix}`
  const feedId = `${homeLink}/`
  const selfAtomLink = `${siteUrl}${localizePath('/atom.xml', locale)}`
  const lastBuildDate = new Date().toISOString()

  const processedPosts = await processPostsForFeed(locale)

  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/rss/atom-styles.xsl"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(title)}</title>
  <subtitle>${escapeXml(description)}</subtitle>
  <link href="${selfAtomLink}" rel="self" type="application/atom+xml"/>
  <link href="${homeLink}" rel="alternate" type="text/html"/>
  <updated>${lastBuildDate}</updated>
  <language>${lang}</language>
  <id>${feedId}</id>
  <author>
    <name>${escapeXml(author)}</name>
    <uri>${siteUrl}</uri>
  </author>
  <generator uri="https://blog.shenlin.black/">Sh3nL1n&apos;s Blog</generator>
  <rights>Copyright © ${new Date().getFullYear()} ${escapeXml(author)}</rights>
  ${processedPosts
    .map(
      ({ post, title: itemTitle, description: itemDesc, author: itemAuthor, link, htmlContent }) => `
  <entry>
    <title>${escapeXml(itemTitle)}</title>
    <link href="${link}" rel="alternate" type="text/html"/>
    <id>${link}</id>
    <updated>${(post.data.updatedDate || post.data.pubDate).toISOString()}</updated>
    <published>${post.data.pubDate.toISOString()}</published>
    <author>
      <name>${escapeXml(itemAuthor)}</name>
    </author>
    <summary type="text">${escapeXml(itemDesc)}</summary>
    <content type="html"><![CDATA[${htmlContent}]]></content>
    ${post.data.tags ? post.data.tags.map((tag) => `<category term="${escapeXml(tag)}" />`).join('\n    ') : ''}
  </entry>`
    )
    .join('')}
</feed>`
}
