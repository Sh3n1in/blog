import type { Locale } from './locales'

/**
 * 界面文案字典。
 * - zh-cn：简体中文（主语言）
 * - en：英文
 * - zh-tw：默认回退到 zh-cn，页面输出时由 OpenCC 统一转换为繁体（台湾用词），
 *   如需个别措辞覆盖，可在 zhTW 中单独定义。
 */
const zhCN = {
  'site.description': '神林 (Sh3nL1n) 的个人技术博客，专注于网络安全、漏洞研究、AI Agent 安全与开发工程实践。',
  'site.titleSuffix': '安全研究与技术笔记',

  'nav.home': '首页',
  'nav.posts': '文章',
  'nav.projects': '项目',
  'nav.tags': '标签',
  'nav.photos': '相册',

  'header.rss': 'RSS 订阅',
  'header.search': '搜索',
  'header.searchShortcut': '搜索 (Ctrl+K)',
  'theme.toggle': '切换主题',
  'lang.switch': '切换语言',

  'footer.rights': '保留所有权利。',

  'home.tagline': '安全研究 · 漏洞分析 · 工程笔记',
  'home.bio1':
    '你好，我是神林（Sh3nL1n）。这里记录我在网络安全、漏洞原理剖析、AI Agent 安全边界以及日常工程实践中的思考与技术笔记。',
  'home.bio2':
    '持续关注 Web 与 Java 生态漏洞研究、大语言模型与多智能体系统的权限隔离与可审计性，偶尔也会分享 CTF 隐写题解与开发环境折腾心得。',
  'home.spotlight': '开源动态',
  'home.spotlightDesc': '过去一年的 GitHub 开源活跃记录：',
  'home.skills': '技能栈',
  'home.skillsDesc': '安全研究与日常工程开发常用的语言与工具栈：',
  'home.posts': '文章',
  'home.viewAll': '查看全部 →',
  'home.pinnedPosts': '置顶精选的 {n} 篇文章：',
  'home.recentPosts': '最新发布的 {n} 篇文章：',
  'home.followers': '关注者',

  'posts.title': '文章',
  'posts.description': '神林的技术文章与安全研究笔记',
  'posts.introduce': '漏洞原理剖析、AI 安全研究、CTF 题解与日常工程折腾记录。',

  'tags.title': '标签',
  'tags.description': '按主题标签浏览全部文章',
  'tags.introduce': '按安全研究方向、编程语言与技术主题归档的文章标签索引。',
  'tags.total': '共 {n} 个标签',
  'tags.postsTotal': '共 {n} 篇文章',
  'tags.empty': '暂无标签',
  'tag.description': '标签 #{tag} 下的文章',
  'tag.count': '{n} 篇文章',

  'projects.title': '项目',
  'projects.description': '神林的开源项目与安全研究工具集',
  'projects.introduce': '个人维护与参与的安全研究计划、漏洞复现代码与工程工具集。',
  'projects.stars': 'Stars',
  'projects.forks': 'Forks',
  'projects.website': '网站',
  'projects.github': 'GitHub',

  'photos.title': '相册',
  'photos.description': '日常随拍与生活光影记录',
  'photos.introduce': '代码与漏洞之外的日常光影片段。',
  'photos.emptyTitle': '相册整理中',
  'photos.emptyDesc': '后续拍摄的日常随拍与旅途光影会更新在这里。',

  'post.readMore': '阅读全文',
  'post.prevPage': '上一页',
  'post.nextPage': '下一页',
  'post.toc': '目录',
  'post.overview': '概览',
  'post.backToPosts': '返回文章列表',
  'post.backToTop': '回到顶部',
  'post.nextPost': '下一篇',
  'post.prevPost': '上一篇',
  'post.recommend': '推荐',
  'post.recommendTitle': '推荐文章',
  'post.encrypted': '加密',
  'post.encryptedTitle': '此文章需要密码解锁阅读',
  'post.minutes': '{n} 分钟',
  'post.words': '{n} 字',
  'post.views': '次阅读',
  'post.loading': '加载中',
  'post.updated': '更新于',
  'post.moreTags': '+{n} 个',
  'post.tagAria': '查看标签 {tag} 下的文章',
  'post.comments': '评论',
  'post.licenseAuthor': '作者：',
  'post.licensePost': '文章：',
  'post.licenseLink': '链接：',
  'post.licenseLabel': '许可协议：',
  'post.onlyZh': '',
  'post.translated': '',
  'post.viewOriginal': '',

  'search.label': '搜索',
  'search.placeholder': '搜索文章...',
  'search.exact': '精确',
  'search.exactTitle': '精确匹配',
  'search.typeToSearch': '输入关键词开始搜索',
  'search.noResults': '没有找到相关结果',
  'search.devMode': '开发模式下不提供搜索结果',

  'encrypt.title': '此文章受密码保护',
  'encrypt.desc': '正文与目录已通过 {alg} 加密，请输入访问密码在本地浏览器解密阅读。',
  'encrypt.hint': '提示：',
  'encrypt.placeholder': '请输入访问密码...',
  'encrypt.inputAria': '文章访问密码',
  'encrypt.toggleVisibility': '显示或隐藏密码',
  'encrypt.submit': '解锁阅读',
  'encrypt.decrypting': '解密中...',
  'encrypt.wrong': '密码错误，解密校验未通过，请重试。',
  'encrypt.empty': '请输入访问密码。',
  'encrypt.insecure': '当前环境非安全上下文（需 HTTPS 或 localhost），浏览器无法启用 Web Crypto 解密接口。',
  'encrypt.footer': 'PBKDF2-SHA256 · AES-256-GCM · 零明文静态构建',
  'encrypt.unlocked': '已在浏览器本地解密（当前会话内自动保持解锁）',
  'encrypt.relock': '重新锁定',
  'encrypt.feedNotice': '🔒 此文章受密码保护，请前往博客输入密码在浏览器本地解密阅读：',

  'notFound.title': '页面不存在',
  'notFound.greeting': '很高兴见到你！',
  'notFound.error': '错误：目录不存在！',
  'notFound.commands': '可用命令：',
}

export type UIKey = keyof typeof zhCN

const en: Record<UIKey, string> = {
  'site.description':
    "Sh3nL1n's personal tech blog on cybersecurity, vulnerability research, AI agent security, and engineering practice.",
  'site.titleSuffix': 'Security Research & Engineering Notes',

  'nav.home': 'Home',
  'nav.posts': 'Posts',
  'nav.projects': 'Projects',
  'nav.tags': 'Tags',
  'nav.photos': 'Photos',

  'header.rss': 'RSS Feed',
  'header.search': 'Search',
  'header.searchShortcut': 'Search (Ctrl+K)',
  'theme.toggle': 'Toggle theme',
  'lang.switch': 'Switch language',

  'footer.rights': 'All rights reserved.',

  'home.tagline': 'Security Research · Vulnerability Analysis · Engineering Notes',
  'home.bio1':
    "Hi, I'm Sh3nL1n (神林). This is where I write about cybersecurity, vulnerability internals, the security boundaries of AI agents, and lessons from day-to-day engineering.",
  'home.bio2':
    'I focus on vulnerability research in the Web and Java ecosystems, and on permission isolation and auditability for LLMs and multi-agent systems. Occasionally I also share CTF steganography write-ups and dev-environment tinkering.',
  'home.spotlight': 'Spotlight',
  'home.spotlightDesc': 'GitHub contributions in the past year:',
  'home.skills': 'Skills',
  'home.skillsDesc': 'Languages and tools I use for security research and engineering:',
  'home.posts': 'Posts',
  'home.viewAll': 'View all →',
  'home.pinnedPosts': '{n} pinned posts:',
  'home.recentPosts': 'Latest {n} posts:',
  'home.followers': 'followers',

  'posts.title': 'Posts',
  'posts.description': "Sh3nL1n's technical articles and security research notes",
  'posts.introduce': 'Vulnerability deep dives, AI security research, CTF write-ups, and engineering notes.',

  'tags.title': 'Tags',
  'tags.description': 'Browse all posts by tag',
  'tags.introduce': 'All post tags, organized by research area, language, and topic. Click a tag to filter.',
  'tags.total': '{n} tags total',
  'tags.postsTotal': '{n} posts total',
  'tags.empty': 'No tags available',
  'tag.description': 'Posts tagged #{tag}',
  'tag.count': '{n} post(s)',

  'projects.title': 'Projects',
  'projects.description': "Sh3nL1n's open-source projects and security research tools",
  'projects.introduce': 'Security research initiatives, vulnerability reproduction code, and engineering tools I maintain or contribute to.',
  'projects.stars': 'Stars',
  'projects.forks': 'Forks',
  'projects.website': 'Website',
  'projects.github': 'GitHub',

  'photos.title': 'Photos',
  'photos.description': 'Everyday snapshots and moments of light',
  'photos.introduce': 'Little moments captured away from code and vulnerabilities.',
  'photos.emptyTitle': 'Album in progress',
  'photos.emptyDesc': 'Everyday snapshots and travel photos will show up here soon.',

  'post.readMore': 'Read more',
  'post.prevPage': 'Previous',
  'post.nextPage': 'Next',
  'post.toc': 'On this page',
  'post.overview': 'Overview',
  'post.backToPosts': 'Back to Posts',
  'post.backToTop': 'Back to top',
  'post.nextPost': 'Next Post',
  'post.prevPost': 'Previous Post',
  'post.recommend': 'REC',
  'post.recommendTitle': 'Recommended post',
  'post.encrypted': 'Locked',
  'post.encryptedTitle': 'This post requires a password to read',
  'post.minutes': '{n} min read',
  'post.words': '{n} words',
  'post.views': 'views',
  'post.loading': 'Loading',
  'post.updated': 'Updated',
  'post.moreTags': '+{n} more',
  'post.tagAria': 'View posts tagged with {tag}',
  'post.comments': 'Comments',
  'post.licenseAuthor': 'Author: ',
  'post.licensePost': 'Post: ',
  'post.licenseLink': 'Link: ',
  'post.licenseLabel': 'License: ',
  'post.onlyZh': 'This article is currently only available in Chinese. An English version is coming soon.',
  'post.translated': 'This article was translated from the original Chinese version with AI assistance.',
  'post.viewOriginal': 'Read the original (中文)',

  'search.label': 'Search',
  'search.placeholder': 'Search posts...',
  'search.exact': 'Exact',
  'search.exactTitle': 'Exact match',
  'search.typeToSearch': 'Type to search',
  'search.noResults': 'No results found',
  'search.devMode': 'No results in development mode',

  'encrypt.title': 'This post is password protected',
  'encrypt.desc': 'The content and table of contents are encrypted with {alg}. Enter the password to decrypt it locally in your browser.',
  'encrypt.hint': 'Hint: ',
  'encrypt.placeholder': 'Enter password...',
  'encrypt.inputAria': 'Post password',
  'encrypt.toggleVisibility': 'Show or hide password',
  'encrypt.submit': 'Unlock',
  'encrypt.decrypting': 'Decrypting...',
  'encrypt.wrong': 'Incorrect password — decryption failed. Please try again.',
  'encrypt.empty': 'Please enter the password.',
  'encrypt.insecure': 'This page is not in a secure context (HTTPS or localhost is required), so the browser cannot use the Web Crypto API.',
  'encrypt.footer': 'PBKDF2-SHA256 · AES-256-GCM · No plaintext in the static build',
  'encrypt.unlocked': 'Decrypted locally in your browser (stays unlocked for this session)',
  'encrypt.relock': 'Lock again',
  'encrypt.feedNotice': '🔒 This post is password protected. Visit the blog and enter the password to read it:',

  'notFound.title': 'Page Not Found',
  'notFound.greeting': 'Nice to meet you!',
  'notFound.error': 'Error: Directory not found!',
  'notFound.commands': 'Available commands:',
}

/** 繁体中文个别措辞覆盖（其余由 OpenCC 自动转换 zh-cn 文案） */
const zhTW: Partial<Record<UIKey, string>> = {}

const DICTS: Record<Locale, Partial<Record<UIKey, string>>> = {
  'zh-cn': zhCN,
  'zh-tw': zhTW,
  en,
}

export function t(locale: Locale, key: UIKey, vars?: Record<string, string | number>): string {
  let text = DICTS[locale][key] ?? zhCN[key] ?? key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v))
    }
  }
  return text
}

export function useTranslations(locale: Locale) {
  return (key: UIKey, vars?: Record<string, string | number>) => t(locale, key, vars)
}
