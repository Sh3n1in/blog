import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AstroIntegration } from 'astro'
import { toTraditional } from '../src/i18n/opencc'

export const PBKDF2_ITERATIONS = 210_000
const SALT_BYTES = 16
const IV_BYTES = 12
const KEY_BYTES = 32
const AUTH_TAG_BYTES = 16

export interface EncryptedPostContent {
  contentHtml: string
  desktopTocHtml?: string
  mobileTocHtml?: string
}

export interface EncryptedEnvelope {
  v: 1
  alg: 'AES-256-GCM'
  kdf: 'PBKDF2-SHA256'
  iter: number
  salt: string
  iv: string
  ct: string
}

export interface PostEncryptionMeta {
  encrypted?: boolean
  password?: string
  passwordHint?: string
}

let cachedDotEnv: Record<string, string> | null = null

function loadDotEnvFiles(rootDir: string): Record<string, string> {
  const mode = process.env.NODE_ENV || 'production'
  const files = ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`]
  const out: Record<string, string> = {}

  for (const name of files) {
    const filePath = path.join(rootDir, name)
    if (!fs.existsSync(filePath)) continue
    const content = fs.readFileSync(filePath, 'utf8')
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      const cleaned = line.startsWith('export ') ? line.slice(7).trim() : line
      const eqIdx = cleaned.indexOf('=')
      if (eqIdx <= 0) continue
      const key = cleaned.slice(0, eqIdx).trim()
      let val = cleaned.slice(eqIdx + 1).trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      if (key) out[key] = val
    }
  }
  return out
}

function getMergedServerEnv(customEnv?: Record<string, string | undefined>): Record<string, string | undefined> {
  if (customEnv) return customEnv
  if (!cachedDotEnv) {
    try {
      cachedDotEnv = loadDotEnvFiles(process.cwd())
    } catch {
      cachedDotEnv = {}
    }
  }
  return { ...cachedDotEnv, ...process.env }
}

/**
 * 判断文章是否开启了密码保护：
 * - frontmatter 显式设置 `encrypted: true`
 * - 或 frontmatter 直接配置了非空 `password`
 */
export function isPostEncrypted(data?: PostEncryptionMeta | null): boolean {
  if (!data) return false
  if (typeof data.password === 'string' && data.password.trim().length > 0) {
    return true
  }
  return Boolean(data.encrypted)
}

/**
 * 将文章 slug 规范化为环境变量后缀，例如：
 * `fastjson-cve-2026-16723` -> `POST_PASSWORD_FASTJSON_CVE_2026_16723`
 */
export function normalizePostEnvKey(postId: string): string {
  const normalized = postId
    .replace(/\/index$/i, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase()
  return `POST_PASSWORD_${normalized}`
}

function parsePasswordMap(raw?: string): Record<string, string> {
  if (!raw || !raw.trim()) return {}
  const trimmed = raw.trim()
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed && typeof parsed === 'object') {
        const out: Record<string, string> = {}
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.length > 0) out[k.trim()] = v
        }
        return out
      }
    } catch {
      // Fall through to key:value parser
    }
  }
  const map: Record<string, string> = {}
  for (const pair of trimmed.split(',')) {
    const idx = pair.indexOf(':')
    if (idx > 0) {
      const slug = pair.slice(0, idx).trim()
      const pwd = pair.slice(idx + 1).trim()
      if (slug && pwd) map[slug] = pwd
    }
  }
  return map
}

/**
 * 按优先级解析文章加密密码：
 * 1. frontmatter `password`
 * 2. 环境变量 `POST_PASSWORD_<NORMALIZED_SLUG>`
 * 3. 环境变量 `BLOG_POST_PASSWORDS`（支持 JSON 或 `slug1:pass1,slug2:pass2`）
 * 4. 全局默认环境变量 `BLOG_ENCRYPT_PASSWORD`
 */
export function resolvePostPassword(
  postId: string,
  data?: PostEncryptionMeta | null,
  customEnv?: Record<string, string | undefined>
): string {
  if (data?.password && data.password.trim().length > 0) {
    return data.password.trim()
  }

  const env = getMergedServerEnv(customEnv)
  const cleanId = postId.replace(/\/index$/i, '')
  const perPostEnvKey = normalizePostEnvKey(cleanId)
  const fromPerPostEnv = env[perPostEnvKey]
  if (fromPerPostEnv && fromPerPostEnv.trim().length > 0) {
    return fromPerPostEnv.trim()
  }

  const map = parsePasswordMap(env.BLOG_POST_PASSWORDS)
  if (map[cleanId]) {
    return map[cleanId]
  }

  const fromGlobal = env.BLOG_ENCRYPT_PASSWORD
  if (fromGlobal && fromGlobal.trim().length > 0) {
    return fromGlobal.trim()
  }

  throw new Error(
    `[post-encrypt] 文章 "${cleanId}" 已开启加密 (encrypted: true)，但未检测到密码。` +
      `请在文章 frontmatter 中设置 password，或在环境变量中配置 ${perPostEnvKey} / BLOG_POST_PASSWORDS / BLOG_ENCRYPT_PASSWORD。`
  )
}

/**
 * 构建期使用 PBKDF2-HMAC-SHA256 + AES-256-GCM 加密文章内容与目录。
 * 密文尾部拼接 16 字节 GCM Auth Tag，与浏览器端 Web Crypto API (AES-GCM) 标准格式完全一致。
 */
export function encryptPostPayload(payload: EncryptedPostContent, password: string): EncryptedEnvelope {
  if (!password) {
    throw new Error('[post-encrypt] Password must not be empty')
  }

  const salt = crypto.randomBytes(SALT_BYTES)
  const iv = crypto.randomBytes(IV_BYTES)
  const key = crypto.pbkdf2Sync(Buffer.from(password, 'utf8'), salt, PBKDF2_ITERATIONS, KEY_BYTES, 'sha256')

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: AUTH_TAG_BYTES })
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8')
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const authTag = cipher.getAuthTag()
  const combined = Buffer.concat([encrypted, authTag])

  return {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: PBKDF2_ITERATIONS,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    ct: combined.toString('base64'),
  }
}

/**
 * Node 侧解密校验（用于构建产物完整性与无损回环自检）。
 */
export function decryptPostPayloadNode(envelope: EncryptedEnvelope, password: string): EncryptedPostContent {
  const salt = Buffer.from(envelope.salt, 'base64')
  const iv = Buffer.from(envelope.iv, 'base64')
  const combined = Buffer.from(envelope.ct, 'base64')

  if (combined.length < AUTH_TAG_BYTES) {
    throw new Error('[post-encrypt] Invalid ciphertext length')
  }

  const ciphertext = combined.subarray(0, combined.length - AUTH_TAG_BYTES)
  const authTag = combined.subarray(combined.length - AUTH_TAG_BYTES)
  const key = crypto.pbkdf2Sync(Buffer.from(password, 'utf8'), salt, envelope.iter, KEY_BYTES, 'sha256')

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: AUTH_TAG_BYTES })
  decipher.setAuthTag(authTag)
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  return JSON.parse(decrypted.toString('utf8')) as EncryptedPostContent
}

interface ParsedFrontmatterPost {
  slug: string
  draft: boolean
  encrypted: boolean
  password?: string
  bodySnippet?: string
}

function scanPostsFromSource(postsDir: string): ParsedFrontmatterPost[] {
  if (!fs.existsSync(postsDir)) return []
  const results: ParsedFrontmatterPost[] = []

  function walk(currentDir: string) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name)
      if (entry.isDirectory()) {
        walk(fullPath)
      } else if (/\.(md|mdx)$/i.test(entry.name)) {
        const raw = fs.readFileSync(fullPath, 'utf8')
        const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
        if (!fmMatch) continue
        const fm = fmMatch[1]
        const body = fmMatch[2] || ''

        const draft = /^draft\s*:\s*true\s*$/m.test(fm)
        const encryptedFlag = /^encrypted\s*:\s*true\s*$/m.test(fm)
        const pwdMatch = fm.match(/^password\s*:\s*(?:['"]([^'"]+)['"]|([^\s#]+))\s*$/m)
        const password = (pwdMatch?.[1] ?? pwdMatch?.[2] ?? '').trim() || undefined

        const rel = path.relative(postsDir, fullPath).replace(/\\/g, '/')
        const slug = rel.replace(/\/index\.(md|mdx)$/i, '').replace(/\.(md|mdx)$/i, '')

        const plainLine = body
          .split(/\r?\n/)
          .map((l) => l.trim())
          .find((l) => l.length >= 16 && !l.startsWith('import ') && !l.startsWith('```') && !l.startsWith('![') && !l.startsWith('<'))

        results.push({
          slug,
          draft,
          encrypted: Boolean(encryptedFlag || password),
          password,
          bodySnippet: plainLine ? plainLine.replace(/[*_`#>[\]]/g, '').trim().slice(0, 24) : undefined,
        })
      }
    }
  }

  walk(postsDir)
  return results.filter((p) => !p.draft)
}

interface EncryptedAuditTarget {
  slug: string
  password?: string
  snippets: string[]
  hasZhSource: boolean
  hasEnEncryptedSource: boolean
}

function collectEncryptedAuditTargets(rootDir: string): EncryptedAuditTarget[] {
  const zhPosts = scanPostsFromSource(path.join(rootDir, 'src/content/posts'))
  const enPosts = scanPostsFromSource(path.join(rootDir, 'src/content/posts-en'))

  const bySlug = new Map<string, EncryptedAuditTarget>()

  const addSnippet = (target: EncryptedAuditTarget, snippet?: string) => {
    if (!snippet || snippet.length < 10) return
    if (!target.snippets.includes(snippet)) {
      target.snippets.push(snippet)
    }
  }

  for (const zh of zhPosts) {
    if (!zh.encrypted) continue
    const target: EncryptedAuditTarget = {
      slug: zh.slug,
      password: zh.password,
      snippets: [],
      hasZhSource: true,
      hasEnEncryptedSource: false,
    }
    addSnippet(target, zh.bodySnippet)
    if (zh.bodySnippet) {
      addSnippet(target, toTraditional(zh.bodySnippet))
    }
    bySlug.set(zh.slug, target)
  }

  for (const en of enPosts) {
    const existing = bySlug.get(en.slug)
    if (existing) {
      if (!existing.password && en.password) existing.password = en.password
      if (en.encrypted) existing.hasEnEncryptedSource = true
      addSnippet(existing, en.bodySnippet)
    } else if (en.encrypted) {
      const target: EncryptedAuditTarget = {
        slug: en.slug,
        password: en.password,
        snippets: [],
        hasZhSource: false,
        hasEnEncryptedSource: true,
      }
      addSnippet(target, en.bodySnippet)
      bySlug.set(en.slug, target)
    }
  }

  return Array.from(bySlug.values())
}

function decodeHtmlEntitiesMinimal(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
}

/**
 * Astro 构建集成插件：在 `astro:build:done` 阶段自动审计所有语言下的加密文章静态产物：
 * 1. 校验各语言（zh-cn / zh-tw / en）加密文章 HTML 中均存在合法的 AES-256-GCM 密文信封且可通过密钥无损解密回环；
 * 2. 校验所有语言的静态 HTML、rss.xml、atom.xml 中均未泄露明文正文片段（含简/繁/英）或访问密码。
 */
export function astroPostEncrypt(): AstroIntegration {
  return {
    name: 'astro-post-encrypt',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const distDir = fileURLToPath(dir)
        const encryptedPosts = collectEncryptedAuditTargets(process.cwd())

        if (encryptedPosts.length === 0) {
          logger.info('Ready (0 encrypted posts in current build).')
          return
        }

        const feedRelCandidates = [
          'rss.xml',
          'atom.xml',
          path.join('zh-tw', 'rss.xml'),
          path.join('zh-tw', 'atom.xml'),
          path.join('en', 'rss.xml'),
          path.join('en', 'atom.xml'),
        ]
        const feeds: { label: string; content: string }[] = []
        for (const relFeed of feedRelCandidates) {
          const feedPath = path.join(distDir, relFeed)
          if (fs.existsSync(feedPath) && fs.statSync(feedPath).isFile()) {
            feeds.push({
              label: relFeed.replace(/\\/g, '/'),
              content: fs.readFileSync(feedPath, 'utf8'),
            })
          }
        }

        const hasZhTwPostsDir = fs.existsSync(path.join(distDir, 'zh-tw', 'posts'))
        const hasEnPostsDir = fs.existsSync(path.join(distDir, 'en', 'posts'))
        let verifiedHtmlVariants = 0

        for (const post of encryptedPosts) {
          const password = resolvePostPassword(post.slug, { encrypted: true, password: post.password })

          const localeVariants = [
            {
              locale: 'zh-cn',
              prefix: '',
              required: post.hasZhSource,
            },
            {
              locale: 'zh-tw',
              prefix: 'zh-tw',
              required: post.hasZhSource && hasZhTwPostsDir,
            },
            {
              locale: 'en',
              prefix: 'en',
              required: post.hasEnEncryptedSource && hasEnPostsDir,
            },
          ] as const

          let postVerifiedCount = 0

          for (const variant of localeVariants) {
            const postsBase = variant.prefix ? path.join(distDir, variant.prefix, 'posts') : path.join(distDir, 'posts')
            const htmlCandidates = [
              path.join(postsBase, post.slug, 'index.html'),
              path.join(postsBase, `${post.slug}.html`),
            ]
            const htmlPath = htmlCandidates.find((p) => fs.existsSync(p))
            const variantLabel = variant.prefix ? `${variant.prefix}/posts/${post.slug}` : `posts/${post.slug}`

            if (!htmlPath) {
              if (variant.required) {
                throw new Error(`[post-encrypt] Missing built HTML output for encrypted post "${variantLabel}"`)
              }
              continue
            }

            const html = fs.readFileSync(htmlPath, 'utf8')
            const hasMarker = html.includes('data-encrypted-post="true"')
            const envelopeMatch = html.match(/data-envelope="([^"]+)"/)
            if (!hasMarker || !envelopeMatch) {
              throw new Error(`[post-encrypt] Built HTML for "${variantLabel}" is missing encrypted payload envelope!`)
            }

            const envelopeJson = decodeHtmlEntitiesMinimal(envelopeMatch[1])
            const envelope = JSON.parse(envelopeJson) as EncryptedEnvelope
            const decrypted = decryptPostPayloadNode(envelope, password)

            if (!decrypted.contentHtml || decrypted.contentHtml.trim().length === 0) {
              throw new Error(`[post-encrypt] Decrypted contentHtml for "${variantLabel}" is empty!`)
            }

            if (password.length >= 4 && html.includes(password)) {
              throw new Error(`[post-encrypt] Password string leak detected in built HTML for "${variantLabel}"!`)
            }

            for (const snippet of post.snippets) {
              if (snippet.length >= 10 && html.includes(snippet)) {
                throw new Error(`[post-encrypt] Plaintext leak detected in built HTML for "${variantLabel}"!`)
              }
            }

            postVerifiedCount++
            verifiedHtmlVariants++
          }

          if (postVerifiedCount === 0) {
            throw new Error(`[post-encrypt] Missing built HTML output across all locales for encrypted post "${post.slug}"`)
          }

          for (const feed of feeds) {
            if (password.length >= 4 && feed.content.includes(password)) {
              throw new Error(`[post-encrypt] Password string leak detected in "${feed.label}" for "${post.slug}"!`)
            }
            for (const snippet of post.snippets) {
              if (snippet.length >= 10 && feed.content.includes(snippet)) {
                throw new Error(`[post-encrypt] Plaintext leak detected in "${feed.label}" for "${post.slug}"!`)
              }
            }
          }
        }

        logger.info(
          `Verified ${encryptedPosts.length} encrypted post(s) across ${verifiedHtmlVariants} HTML variant(s) and ${feeds.length} feed(s) (PBKDF2-SHA256 ${PBKDF2_ITERATIONS} iter + AES-256-GCM, zero HTML/RSS/Atom leaks).`
        )
      },
    },
  }
}

export default astroPostEncrypt
