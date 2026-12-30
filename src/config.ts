import type {
  AnalyticsConfig,
  CommentConfig,
  GithubConfig,
  Link,
  PhotosConfig,
  PostConfig,
  ProjectConfig,
  Site,
  SkillsShowcaseConfig,
  SocialLink,
  TagsConfig,
} from '~/types'

export const SITE: Site = {
  title: "Sh3nL1n's Blog",
  description: '神林 (Sh3nL1n) 的个人技术博客，专注于网络安全、漏洞研究、AI Agent 安全与开发工程实践。',
  website: 'https://blog.shenlin.black/',
  lang: 'zh-CN',
  base: '/',
  author: '神林',
  ogImage: '/og-image.webp',
  transition: false,
  themeAnimation: true,
}

export const HEADER_LINKS: Link[] = [
  {
    name: 'Posts',
    url: '/posts',
  },
  {
    name: 'Projects',
    url: '/projects',
  },
  {
    name: 'Tags',
    url: '/tags',
  },
]

export const FOOTER_LINKS: Link[] = [
  {
    name: 'Home',
    url: '/',
  },
  {
    name: 'Posts',
    url: '/posts',
  },
  {
    name: 'Projects',
    url: '/projects',
  },
  {
    name: 'Tags',
    url: '/tags',
  },
  {
    name: 'Photos',
    url: '/photos',
  },
]

export const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'github',
    url: 'https://github.com/Sh3n1in',
    icon: 'icon-[ri--github-fill]',
  },
  {
    name: 'twitter',
    url: 'https://x.com/sh3nl1n',
    icon: 'icon-[ri--twitter-x-fill]',
  },
  {
    name: 'bilibili',
    url: 'https://space.bilibili.com/3546690906753177',
    icon: 'icon-[ri--bilibili-fill]',
  },
]

export const SKILLSSHOWCASE_CONFIG: SkillsShowcaseConfig = {
  SKILLS_ENABLED: true,
  SKILLS_DATA: [
    {
      direction: 'left',
      skills: [
        {
          name: 'Python',
          icon: 'icon-[skill-icons--python-dark]',
          url: 'https://www.python.org/',
        },
        {
          name: 'Java',
          icon: 'icon-[skill-icons--java-dark]',
          url: 'https://openjdk.org/',
        },
        {
          name: 'Go',
          icon: 'icon-[skill-icons--golang]',
          url: 'https://go.dev/',
        },
        {
          name: 'Rust',
          icon: 'icon-[skill-icons--rust]',
          url: 'https://www.rust-lang.org/',
        },
        {
          name: 'TypeScript',
          icon: 'icon-[skill-icons--typescript]',
          url: 'https://www.typescriptlang.org/',
        },
        {
          name: 'C++',
          icon: 'icon-[skill-icons--cpp]',
          url: 'https://isocpp.org/',
        },
      ],
    },
    {
      direction: 'right',
      skills: [
        {
          name: 'FastAPI',
          icon: 'icon-[skill-icons--fastapi]',
          url: 'https://fastapi.tiangolo.com/',
        },
        {
          name: 'Flask',
          icon: 'icon-[skill-icons--flask-dark]',
          url: 'https://flask.palletsprojects.com/',
        },
        {
          name: 'Spring',
          icon: 'icon-[skill-icons--spring-dark]',
          url: 'https://spring.io/',
        },
        {
          name: 'Node.js',
          icon: 'icon-[skill-icons--nodejs-dark]',
          url: 'https://nodejs.org/',
        },
        {
          name: 'Astro',
          icon: 'icon-[skill-icons--astro]',
          url: 'https://astro.build/',
        },
        {
          name: 'Tailwind CSS',
          icon: 'icon-[skill-icons--tailwindcss-dark]',
          url: 'https://tailwindcss.com/',
        },
      ],
    },
    {
      direction: 'left',
      skills: [
        {
          name: 'Linux',
          icon: 'icon-[skill-icons--linux-dark]',
          url: 'https://www.kernel.org/',
        },
        {
          name: 'Docker',
          icon: 'icon-[skill-icons--docker]',
          url: 'https://www.docker.com/',
        },
        {
          name: 'Kubernetes',
          icon: 'icon-[skill-icons--kubernetes]',
          url: 'https://kubernetes.io/',
        },
        {
          name: 'PostgreSQL',
          icon: 'icon-[skill-icons--postgresql-dark]',
          url: 'https://www.postgresql.org/',
        },
        {
          name: 'Git',
          icon: 'icon-[skill-icons--git]',
          url: 'https://git-scm.com/',
        },
        {
          name: 'VS Code',
          icon: 'icon-[skill-icons--vscode-dark]',
          url: 'https://code.visualstudio.com/',
        },
      ],
    },
  ],
}

export const GITHUB_CONFIG: GithubConfig = {
  ENABLED: true,
  GITHUB_USERNAME: 'Sh3n1in',
  TOOLTIP_ENABLED: true,
}

export const POSTS_CONFIG: PostConfig = {
  title: 'Posts',
  description: '神林的技术文章与安全研究笔记',
  introduce: '漏洞原理剖析、AI 安全研究、CTF 题解与日常工程折腾记录。',
  author: '神林',
  homePageConfig: {
    size: 5,
    type: 'compact',
  },
  postPageConfig: {
    size: 10,
    type: 'image',
    coverLayout: 'right',
  },
  tagsPageConfig: {
    size: 10,
    type: 'time-line',
  },
  ogImageUseCover: true,
  postType: 'coverTop',
  imageDarkenInDark: true,
  readMoreText: 'Read more',
  prevPageText: 'Previous',
  nextPageText: 'Next',
  tocText: 'On this page',
  backToPostsText: 'Back to Posts',
  nextPostText: 'Next Post',
  prevPostText: 'Previous Post',
  recommendText: 'REC',
  wordCountView: true,
}

export const COMMENT_CONFIG: CommentConfig = {
  enabled: true,
  system: 'gitalk',
  gitalk: {
    clientID: import.meta.env.PUBLIC_GITHUB_CLIENT_ID,
    clientSecret: import.meta.env.PUBLIC_GITHUB_CLIENT_SECRET,
    repo: 'gitalk-comment',
    owner: 'Sh3n1in',
    admin: ['Sh3n1in'],
    language: 'zh-CN',
    perPage: 5,
    pagerDirection: 'last',
    createIssueManually: false,
    distractionFreeMode: false,
    enableHotKey: true,
  },
}

export const TAGS_CONFIG: TagsConfig = {
  title: 'Tags',
  description: '按主题标签浏览全部文章',
  introduce: '按安全研究方向、编程语言与技术主题归档的文章标签索引。',
}

export const PROJECTS_CONFIG: ProjectConfig = {
  title: 'Projects',
  description: '神林的开源项目与安全研究工具集',
  introduce: '个人维护与参与的安全研究计划、漏洞复现代码与工程工具集。',
}

export const PHOTOS_CONFIG: PhotosConfig = {
  title: 'Photos',
  description: '日常随拍与生活光影记录',
  introduce: '代码与漏洞之外的日常光影片段。',
}

export const ANALYTICS_CONFIG: AnalyticsConfig = {
  vercount: {
    enabled: true,
  },
  umami: {
    enabled: false,
    websiteId: '',
    serverUrl: 'https://cloud.umami.is/script.js',
  },
}
