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
pnpm run new -- "博客标题"
pnpm run new -- "Docker 排障记录" --dir docker-notes
pnpm run new -- "一份资料的翻译" --type translation
```

命令默认根据标题创建文章目录，也可以通过 `--dir` 指定目录名。编辑生成的 `src/content/posts/<文章目录>/index.md`，图片放在同一目录。网址自动使用文章所在目录名，例如 `docker-notes/index.md` 对应 `/posts/docker-notes/`，无需填写额外的链接字段。书籍与章节也按所在目录生成网址；重命名目录会改变对应网址，同一类内容的目录名应保持唯一（章节只需在同一本书内唯一）。预览满意后，将 `draft` 改为 `false`，执行：

```sh
pnpm run verify
```

提交并推送到 `dev`，检查满意后再合并到 `main`。完整字段和图书组织方式见 [写作指南](docs/WRITING.md)。

搜索使用上次正式构建的索引，修改内容后执行 `pnpm run build` 更新。草稿和未来文章只在开发环境显示，正式构建不会收录。

## 维护学习路线

`/learning/` 用二维 SVG 展示手绘分支图，下方是可以展开阅读的学习手记。地图初始画面与正文在构建时生成，无需 WebGL；关闭 JavaScript 后仍可浏览地图、展开笔记。手机上可左右滑动地图，或直接阅读下方目录。每个学习项在 `src/content/learning/` 下使用一个 Markdown 文件，正文可写目标、实践笔记和资料链接。当前包括 GPU 运维学习、Kumano、CatProbe、ShuShuYouShu，以及 2026-11-23 至 2026-12-02 已完成的 DeepFlow 部署与使用；GPU 基础、HAMi、GPU 监控、模型推理与训练调度统一写在 GPU 运维学习手记中，按章节记录进度、实验目标与资料。

```yaml
---
title: Kubernetes 基础
summary: 在实验集群中学习 Pod 调度并记录常见故障。
stage: 云原生实践
topic: 云原生
status: in-progress
focus: Pod 调度与排障
note: 正在对比资源不足和亲和性约束两类调度失败。
start: "2026-04-01"
next: 部署第一个实验集群
draft: false
---
```

每个文件对应一条分支，地图显示标题与状态，地图和手记均不显示序号。`summary` 是必填的一句话简介，也显示在手记目录中。手记优先排列关注中和探索中的事项，各组按 `start` 从新到旧排列，无需填写 `stageOrder` 或 `order`。默认显示前 5 条，其余放在“更早的记录”折叠区；所有单条手记默认折叠，点击后展开阅读。地图保留完整时间线，点击较早事项也会自动展开对应的折叠区和手记。点击曲线、圆点或标题可跳转并展开手记，阅读完整 Markdown 正文、日期、简记（`note`）和下一步（`next`）；也可直接点击目录展开或收起。用 `focus` 写最近研究的具体问题，最新的关注中或探索中事项会展示在页首的“最近在琢磨”区域。

`topic` 用于组织主题，子分支用 `parent` 引用父节点的文件标识，例如 `parent: gpu`。必填的 `start` 和可选的 `end` 使用带引号的日期。`dateKind` 默认是 `started`，此时 `start` 表示实际开始日期（计划事项显示为“计划开始”）；未确定实际开始日期时使用 `dateKind: recorded`，以首次记录日期作为地图起点，进行中事项显示“开始记录”，计划事项显示“纳入计划”。开始学习后，将计划事项改为 `in-progress`，并把 `dateKind` 和 `start` 更新为实际开始信息。

横向位置由日期决定；子事项必须在父事项开始后分叉，若父事项已有结束日期，子事项不能晚于父事项结束。节点可独立更新，`draft: true` 可隐藏尚未发布的记录。公开节点的父节点也应公开。后续计划写清目标与预期产出，已完成的实验再补充实际结果。

`watching` 为关注中，`in-progress` 为探索中，`paused` 为暂停。未填写 `end` 的非计划分支延伸至当前日期，图上会标注“记录至”的日期。浏览器按 `src/config.ts` 中的时区（默认北京时间）在打开页面时校正日期，每分钟检查一次跨天变化，切回页面时也会立即检查；曲线、日期刻度和页脚年份随之更新，无需重新构建或发布。关闭 JavaScript 时显示构建日生成的地图。`planned` 用虚线和空心节点标记，未来计划也会完整纳入地图范围，跨过计划日期不会自动改变状态。事项结束时填入 `end`，曲线会回到其父线；根事项回到主线，回归日期保持不变。`settling` 表示完成待整理，笔记整理完后可改为 `completed`。`frozen` 表示停止关注，填写 `end` 后同样回归父线。

## 个人信息配置

- `src/config.ts`：姓名、简介与社交链接。
- `src/pages/about.astro`：关于页面正文。
- `public/avatar.svg`：首页与关于页使用的矢量头像，原图保存在 `public/avatar.png`。
- `src/styles/global.css`：共享样式入口；配色在 `tokens.css`，站点外框在 `shell.css`，正文排版在 `reading.css`，其余按页面用途拆分。学习页样式单独位于 `learning.css`。
- `public/share.png`：分享封面，SVG 源文件为 `public/share.svg`。

全站使用本地提供的「霞鹜文楷」保持手写风格，正文使用常规字重，标题与辅助标注使用中等字重；代码保留等宽字体。`scripts/handwriting-fonts.mjs` 会在 Astro 启动和构建时根据 `src/` 中的文字生成 WOFF2 子集，新文章的字也会自动加入。生成文件位于 `.astro/handwriting/`，无需提交；字体的 OFL 许可随站点发布于 `public/fonts/OFL.txt`。字号入口为 `tokens.css` 的 `--text-body` 与 `--text-small`。

默认站点域名为 `https://xiaolaji.site`；部署到其他域名时，设置环境变量 `SITE_URL`，或修改 `astro.config.mjs`。当前未配置线上部署。

## 构建

`pnpm run build` 执行内容校验、Astro 类型检查、静态构建和中文 Pagefind 索引。输出目录为 `dist/`，可部署到静态托管平台。

`pnpm run verify` 还会检查格式、回归测试，以及生成页面的根路径与相对链接、图片、页内和跨页锚点及主标题。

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
