import { glob } from 'astro/loaders'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { POSTS_CONFIG } from '~/config'
import type { CoverLayout, PostType } from '~/types'

const createPostSchema = ({ image }: { image: any }) =>
  z
    .object({
      title: z.string(),
      description: z.string(),
      pubDate: z.date(),
      tags: z.array(z.string()).optional(),
      updatedDate: z.date().optional(),
      author: z.string().default(POSTS_CONFIG.author),
      cover: image().optional(),
      ogImage: image().optional(),
      recommend: z.boolean().default(false),
      postType: z.custom<PostType>().optional(),
      coverLayout: z.custom<CoverLayout>().optional(),
      pinned: z.boolean().default(false),
      draft: z.boolean().default(false),
      license: z.string().optional(),
      encrypted: z.boolean().default(false),
      password: z.string().optional(),
      passwordHint: z.string().optional(),
    })
    .transform((data) => {
      const isEncrypted = Boolean(data.encrypted || (data.password && data.password.trim().length > 0))
      return {
        ...data,
        encrypted: isEncrypted,
        ogImage: POSTS_CONFIG.ogImageUseCover && data.cover ? data.cover : data.ogImage,
      }
    })

const posts = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/posts',
  }),
  schema: createPostSchema,
})

const postsEn = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/posts-en',
  }),
  schema: createPostSchema,
})

const projects = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/projects',
  }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      nameEn: z.string().optional(),
      description: z.string(),
      descriptionEn: z.string().optional(),
      githubUrl: z.string().optional(),
      website: z.string().optional(),
      type: z.string().default('icon'),
      icon: z.union([image(), z.string()]).optional(),
      imageClass: z.string().optional(),
      star: z.number().optional(),
      fork: z.number().optional(),
      order: z.number().default(99),
      draft: z.boolean().default(false),
    }),
})

export const collections = { posts, postsEn, projects }
