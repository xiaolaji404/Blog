# 星陨的博客

基于 Astro、TypeScript 和原生 CSS 的中文个人博客，内容使用 Markdown 管理。站点支持博客文章、图书章节、学习路线、中文搜索、RSS、代码复制和图片放大。

线上站点：[https://xiaolaji.site](https://xiaolaji.site)

## 本地开发

需要 Node.js `>=22.23.4` 和 pnpm。

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

根据终端输出打开本地地址。

## 写作

创建文章：

```sh
pnpm run new -- "文章标题"
pnpm run new -- "Docker 排障记录" --dir docker-notes
pnpm run new -- "一份资料的翻译" --type translation
```

文章位于 `src/content/posts/<文章目录>/index.md`，图片放在同一目录。文章网址直接使用上一级目录名，例如 `docker-notes/index.md` 对应 `/posts/docker-notes/`，不需要填写 `slug`。图书章节和学习手记也遵循同样的目录规则，重命名目录会改变网址。

写完后将 `draft` 改为 `false`。字段和内容组织方式见[写作指南](docs/WRITING.md)。

## 构建与检查

```sh
pnpm run check       # Astro 类型检查
pnpm run test        # 运行测试
pnpm run build       # 生成 dist/ 静态站点
pnpm run verify      # 完整检查和构建
pnpm run preview     # 预览构建结果
```

部署时使用 `pnpm run build`，发布目录为 `dist/`。如果部署到其他域名，请设置 `SITE_URL`。

## 主要目录

- `src/content/posts/`：博客文章
- `src/content/books/`：图书和章节
- `src/content/learning/`：学习路线手记
- `src/config.ts`：站点名称、简介和社交链接
- `src/pages/`：页面和路由
- `public/`：头像、分享封面和其他静态资源
- `scripts/`：新建文章、构建检查等脚本

## Git 工作流

日常写作和开发提交到 `dev` 分支；确认内容和构建结果无误后，再将 `dev` 合并到 `main`，由 `main` 作为线上站点版本。

## 许可证

本仓库使用 [MITNC-1.0](https://github.com/the-shop/mitnc) 许可证。完整条款见 [LICENSE](LICENSE)。
