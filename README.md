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
summary: 在实验集群中学习 Pod 调度并记录常见故障。
stage: 云原生实践
stageOrder: 2
order: 1
topic: 云原生
status: in-progress
focus: Pod 调度与排障
note: 正在对比资源不足和亲和性约束两类调度失败。
start: "2026-04-01"
next: 部署第一个实验集群
draft: false
---
```

每个文件对应一条分支。`summary` 是必填的一句话简介，悬停在曲线上或用键盘聚焦节点时显示。点击曲线或节点可打开完整详情，包括状态、日期、简记（`note`）和下一步（`next`）；再次点击或按 Esc 可关闭。用 `focus` 写最近研究的具体问题，关注中和探索中的分支会在末端显示这句话，省略时显示标题。

`topic` 用于组织主题，子分支用 `parent` 引用父节点的文件标识，例如 `parent: observability`。必填的 `start` 和可选的 `end` 使用带引号的日期。横向位置由日期决定；子事项必须在父事项开始后分叉，若父事项已有结束日期，子事项不能晚于父事项结束。节点可独立更新，`draft: true` 可隐藏尚未发布的记录。公开节点的父节点也应公开。

`watching` 为关注中，`in-progress` 为探索中，`paused` 为暂停。未填写 `end` 的进行中分支会在浏览器中延伸至当天；`planned` 只在计划日期显示节点，不绘制分支。事项结束时填入 `end`，曲线会回到其父线；根事项回到主线。`settling` 表示完成待整理，笔记整理完后可改为 `completed`。`frozen` 表示停止关注，填写 `end` 后同样回归父线。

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
