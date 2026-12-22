# Markdown 写作指南

## 一篇博客

```yaml
---
title: "一次问题排查"
slug: incident-notes
description: "问题表现、排查过程与最终处理方式。"
pubDatetime: 2026-12-22T10:00:00+08:00
type: original
tags: ["Linux", "排障"]
draft: false
---
```

正文建议从二级标题（`##`）开始；已有的一级标题会在构建时自动降一级，页面标题由文章信息生成。正文使用普通 Markdown。每篇博客都放在自己的目录中，Markdown 和图片、附件保持同级，例如 `src/content/posts/my-post/index.md` 与 `src/content/posts/my-post/image.png`，图片用 `![说明](./image.png)` 引用。

- `slug` 决定固定地址 `/posts/incident-notes/`，发布后保持不变。
- `type` 可选 `original`（原创）、`translation`（译文）、`interpretation`（解读）。
- `modDatetime` 可选，记录内容更新时间；时间建议写明 `+08:00`。
- `featured: true` 可指定首页重点文章，未指定时使用最近文章。
- `ogImage` 可选，覆盖默认分享封面。

## 代码块

在三个反引号后标注语言，就会使用对应的语法高亮，颜色随站点亮暗模式切换。无需手动引入脚本。

| 内容                   | 语言标记                                                   |
| ---------------------- | ---------------------------------------------------------- |
| Shell 命令、PowerShell | `bash`、`sh`、`powershell`                                 |
| 容器与运维配置         | `dockerfile`、`yaml`、`nginx`、`toml`、`ini`               |
| 程序                   | `python`、`go`、`rust`、`java`、`javascript`、`typescript` |
| 网页与数据             | `html`、`css`、`json`、`sql`、`markdown`、`diff`           |
| 日志、命令输出         | `text`（保持纯文本）                                       |

例如，下面会显示文件名、行号，并突出第 2–3 行：

````md
```yaml title="deployment.yaml" line-numbers {2-3}
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
```
````

`title`、`line-numbers` 和 `{2-3}` 都可省略；也支持 `{1,3-5}`。`py`、`python3`、`js`、`ts`、`yml`、`golang` 等常见别名也可使用。未标注或不认识的语言会按纯文本显示，日志不会被猜成程序语言。

长行默认横向滚动，代码框右上角可单独开启自动换行；“复制”只复制代码正文，文件名、行号和按钮文字不会混入内容。

## 翻译与解读

增加来源信息：

```yaml
type: translation
source:
  title: "原文标题"
  author: "原作者"
  url: "https://original.example/article"
  kind: article
  version: "对应版本或版次"
  permission: "原作许可或授权说明"
```

`kind` 可选文章 `article`、图书 `book`、教程 `tutorial`、分享或演讲 `talk`。

正文中的额外补充标记为“译者注”，自己的评论单列“我的理解与实践”。来源字段与文章规范地址分别管理。

## 图书与教程

图书与博客完全独立：一本书使用一个介绍 Markdown，加若干章节 Markdown。每个章节也有自己的目录，章节 Markdown 和该章节的图片、附件保持同级。

`src/content/books/my-book/book.md`：

```yaml
---
title: "我的学习手册"
slug: my-book
description: "这份手册讨论的内容。"
author: "星陨"
status: updating
draft: false
---
在这里写本书的介绍。
```

`src/content/books/my-book/chapters/01-basics/01-intro/index.md`：

```yaml
---
title: "第一章：开始"
slug: intro
book: my-book
order: 1
section: "第一部分 · 基础"
sectionSlug: basics
sectionOrder: 1
description: "本章简介。"
draft: false
---
## 本章内容

正文。
```

一本书的所有内容都放在同一个目录下：`src/content/books/my-book/book.md`、`src/content/books/my-book/chapters/01-basics/01-intro/index.md` 以及章节资源。书籍地址为 `/books/my-book/`，章节地址为 `/books/my-book/intro/`，分组页地址为 `/books/my-book/category/basics/`。左侧分组标题本身可以点击进入分组页，分组页会列出该部分的所有文档。不同书籍可以使用相同章节 slug；同一本书中的章节 slug 和 order 必须唯一。`section` 是左侧分组名称，`sectionSlug` 决定分组页固定地址，`sectionOrder` 控制分组顺序；章节仍按 `order` 排列。章节图片使用相对路径，例如 `![架构图](./architecture.png)`。建议用 `01-basics/01-intro` 这样的数字前缀体现目录层级，网站固定地址仍然由 frontmatter 的 `slug` 决定。不填写 `section` 时会归入“章节”分组。

### 章节顺序

章节导航不依赖文件名排序，而是由 frontmatter 明确控制：

```yaml
section: "第一部分 · 基础"
sectionSlug: basics
sectionOrder: 1
order: 2
```

`sectionOrder` 控制一级分组顺序，`order` 控制章节顺序。目录名中的 `01`、`02` 只是帮助你在编辑器中快速识别层级；调整顺序时请同步修改 frontmatter，避免代码目录和网站导航不一致。

`status` 为 `updating`（更新中）或 `completed`（已完成）。图书介绍也支持 `source` 原作信息。

## 预览与发布

```sh
npm run dev -- --background
npm run verify
npm run preview
```

开发模式显示草稿和未来文章，生产构建统一排除。静态站点的定时文章需要在发布时间后重新构建才会发布。

搜索来自生产构建，草稿不进入搜索索引。写作时如需更新搜索，运行 `npm run build`。

目前只在 `dev` 开发；合并到 `main` 与线上发布由你确认。
