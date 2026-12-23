# 星陨的博客

从 **Astro 官方 Minimal 空白模板**创建的中文个人博客。使用 Astro、TypeScript 和原生 CSS，日常内容用 Markdown 管理。

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

本仓库使用官方 `MITNC-1.0`（MIT + NO CLAUDE）许可证，完整条款见 [LICENSE](LICENSE)。它是 source-available 许可证，不是 OSI 认可的标准开源许可证；仅适用于我拥有版权或有权再许可的内容。许可证说明以 [the-shop/mitnc](https://github.com/the-shop/mitnc) 为准。

支持亮暗主题、博客文章、独立的图书章节、中文搜索、RSS、代码复制和图片放大。博客与图书教程是两套独立的 Markdown 内容系统；首页结构与阅读层次参考 [Jimmy Song](https://jimmysong.io/zh/)，页面与样式独立实现。

## 开始使用

需要 Node.js 24 LTS。

```sh
pnpm install --frozen-lockfile
pnpm run dev -- --background
```

根据终端输出打开本地地址。管理服务可使用 `pnpm astro dev status`、`pnpm astro dev logs`、`pnpm astro dev stop`。

## 发布博客

```sh
pnpm run new -- "博客标题" --slug my-post
pnpm run new -- "一份资料的翻译" --slug translated-notes --type translation
```

编辑生成的 `src/content/posts/<slug>/index.md`，图片放在同一目录。预览满意后，将 `draft` 改为 `false`，执行：

```sh
pnpm run verify
```

提交并推送到 `dev`，检查满意后再合并到 `main`。完整字段和图书组织方式见 [写作指南](docs/WRITING.md)。

搜索使用上次正式构建的索引，修改内容后执行 `pnpm run build` 更新。草稿和未来文章只在开发环境显示，正式构建不会收录。

## 维护学习路线

`/learning/` 展示学习规划。每个学习项在 `src/content/learning/` 下使用一个 Markdown 文件，正文可写目标、实践笔记和资料链接。初始内容均为示例，请替换为自己的实际进度。

```yaml
---
title: Kubernetes 基础
stage: 云原生实践
stageOrder: 2
order: 1
status: planned
draft: false
---
```

`stage` 为阶段名称，同一阶段使用相同的 `stageOrder`，阶段按 `stageOrder` 升序排列，阶段内按 `order` 升序排列。`status` 可设为 `planned`（计划中）、`in-progress`（进行中）或 `completed`（已完成）。设置 `draft: true` 可隐藏该项，更新后重新构建发布。

## 个人信息配置

- `src/config.ts`：姓名、简介与社交链接。
- `src/pages/about.astro`：关于页面正文。
- `public/avatar.svg`：首页与关于页使用的矢量头像，原图保存在 `public/avatar.png`。
- `src/styles/global.css`：统一的配色、排版、布局与响应式样式。
- `public/share.png`：分享封面，SVG 源文件为 `public/share.svg`。

默认站点域名为 `https://xiaolaji.site`；部署到其他域名时，设置环境变量 `SITE_URL`，或修改 `astro.config.mjs`。当前未配置线上部署。

## 构建

`pnpm run build` 执行内容校验、Astro 类型检查、静态构建和中文 Pagefind 索引。输出目录为 `dist/`，可部署到静态托管平台。

`pnpm run verify` 还会检查格式、回归测试，以及生成页面的站内链接、图片和主标题。

## EdgeOne Pages 部署

这是 Astro 的静态站点，不需要 Node 服务器适配器。EdgeOne Pages 项目连接仓库后填写以下构建配置：

- 构建命令：`pnpm run build`
- 输出目录：`dist`
- Node.js 版本：`22.23.4` 或更高的偶数版本

仓库中的 `packageManager` 字段和 `pnpm-lock.yaml` 会让构建环境使用固定的 pnpm 版本。部署时可设置 `SITE_URL` 为实际域名，生成正确的 sitemap 和规范链接。

## 作为模板发布

复制仓库后执行 `pnpm install`，修改 `src/config.ts`、`src/pages/about.astro` 和 `public/avatar.svg`，再把文章放入 `src/content/posts/`。`dist/`、`.astro/`、`node_modules/` 和环境变量文件已排除在版本控制之外，模板仓库可以直接作为 Astro 项目起点。

## 内容与来源

已迁入原博客的三篇博客和对应图片，保持原有固定地址。译文与解读会展示原作来源；内容授权以各篇原作与作者的说明为准。

Astro 官方空白模板初始化命令：

```sh
pnpm create astro@latest --template minimal
```
