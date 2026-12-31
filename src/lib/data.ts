import { getCollection, type CollectionEntry } from 'astro:content'
import type { Locale } from '~/i18n'

export type PostEntry = (CollectionEntry<'posts'> | CollectionEntry<'postsEn'>) & {
  __untranslated?: boolean
}

// 文章按时间排序
export function postsSort<T extends PostEntry>(posts: T[]): T[] {
  return posts.slice().sort((a, b) => {
    const dateA = a.data.updatedDate ?? a.data.pubDate
    const dateB = b.data.updatedDate ?? b.data.pubDate
    return new Date(dateB).getTime() - new Date(dateA).getTime()
  })
}

// 获取指定语言下的所有非草稿文章（英文优先取 postsEn，缺失时优雅回退到中文并标记 __untranslated）
export async function getAllPosts(locale: Locale = 'zh-cn'): Promise<PostEntry[]> {
  const zhPosts = (await getCollection('posts')).filter((post) => !post.data.draft)

  if (locale !== 'en') {
    return postsSort(zhPosts)
  }

  let enPosts: CollectionEntry<'postsEn'>[] = []
  try {
    enPosts = (await getCollection('postsEn')).filter((post) => !post.data.draft)
  } catch {
    enPosts = []
  }

  const enById = new Map(enPosts.map((p) => [p.id, p]))
  const merged: PostEntry[] = zhPosts.map((zh) => {
    const en = enById.get(zh.id)
    if (en) return en
    return Object.assign({}, zh, { __untranslated: true })
  })

  // 如果 postsEn 中有独立于 posts 的英文文章也一并合并
  for (const en of enPosts) {
    if (!zhPosts.some((z) => z.id === en.id)) {
      merged.push(en)
    }
  }

  return postsSort(merged)
}

// 获取所有置顶文章
export async function getPinnedPosts(locale: Locale = 'zh-cn'): Promise<PostEntry[]> {
  const allPosts = await getAllPosts(locale)
  return postsSort(allPosts.filter((post) => post.data.pinned))
}

// 获取最新的固定数量的文章
export async function getNumPosts(size: number, locale: Locale = 'zh-cn'): Promise<PostEntry[]> {
  const allPosts = await getAllPosts(locale)
  return allPosts.slice(0, size)
}

// 获取标签
export async function getAllTags(locale: Locale = 'zh-cn'): Promise<Record<string, number>> {
  const allPosts = await getAllPosts(locale)
  const tags = allPosts.flatMap((post) => post.data.tags || [])
  return tags.reduce(
    (acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )
}

// 获取project，按 order 升序排列
export async function getAllProjects(): Promise<CollectionEntry<'projects'>[]> {
  const allProjects = await getCollection('projects')
  return allProjects
    .filter((project) => !project.data.draft)
    .sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99))
}
