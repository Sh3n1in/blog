# Sh3nL1n's Blog

个人技术博客与安全研究笔记站点：**[https://blog.shenlin.black/](https://blog.shenlin.black/)**

聚焦于网络安全、Web / Java 生态漏洞剖析、AI Agent 权限边界与安全研究、CTF 隐写题解以及日常工程开发实践。

## 技术栈

- **框架**：[Astro 6](https://astro.build/) + [React 19](https://react.dev/)
- **样式**：[Tailwind CSS v4](https://tailwindcss.com/) + 自定义思源宋体（`SourceHanSerifCN-VF`）与 `Geist` / `Lexend` 排版
- **代码高亮与增强**：Expressive Code、KaTeX 数学公式、自定义 Remark/Rehype 插件与 LQIP 渐进式图片模糊占位
- **全文检索**：[Pagefind](https://pagefind.app/) 静态全文索引
- **评论系统**：Gitalk（配合 Vercel Edge Function 自建无密钥泄露 OAuth Token 交换代理 `api/oauth/access_token.ts`）

## 目录结构

```text
.
├── api/oauth/            # Gitalk GitHub OAuth Token 交换边缘函数
├── plugins/              # Markdown / Rehype 自定义扩展插件
├── public/               # 静态字体、站点图标、OG 社交卡片与 RSS 样式
└── src/
    ├── assets/           # 静态图片与相册资源
    ├── components/       # 页面 UI 与文章排版组件
    ├── content/
    │   ├── posts/        # 博客文章（MDX）
    │   └── projects/     # 开源与安全研究项目卡片（MDX）
    ├── layouts/          # 全局布局、页头与页脚
    ├── lib/              # 内容检索、RSS/Atom 生成与相册工具函数
    ├── pages/            # 路由页面与订阅源端点
    ├── styles/           # 全局主题变量与排版样式
    └── config.ts         # 站点全局元数据、导航、技能栈与评论配置
```

## 本地开发与构建

环境要求：`Node.js >= 22`、`pnpm`

```bash
# 安装依赖
pnpm install

# 启动本地开发服务器 (http://localhost:4321)
pnpm dev

# 类型检查 + 生产构建 + Pagefind 搜索索引生成
pnpm build

# 本地预览构建产物
pnpm preview
```

## 新增内容

- **发布新文章**：在 `src/content/posts/<slug>/index.mdx` 下创建文章，封面图置于同级 `assets/` 目录并在 frontmatter 中通过 `./assets/cover.png` 引用。
- **添加展示项目**：在 `src/content/projects/<slug>/index.mdx` 下创建项目配置。
- **添加摄影相册**：将照片放入 `src/assets/photos/<album>/`，并在 `src/lib/photos.ts` 的 `PhotosList` 中登记相册信息。

## License

代码部分采用 [MIT License](./LICENSE)，博客原创文章除特别声明外均采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 许可协议。
