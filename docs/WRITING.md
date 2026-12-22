# Markdown 写作指南

## 一篇文章

```yaml
---
title: "一次问题排查"
slug: incident-notes
description: "问题表现、排查过程与最终处理方式。"
pubDatetime: 2026-12-22T10:00:00+08:00
topic: engineering
type: original
tags: ["Linux", "排障"]
draft: false
---
```

正文建议从二级标题（`##`）开始；已有的一级标题会在构建时自动降一级，页面标题由文章信息生成。正文使用普通 Markdown。图片可以放在文章旁边，用 `![说明](./image.png)` 引用。

- `slug` 决定固定地址 `/posts/incident-notes/`，发布后保持不变，文件位置与标题可以调整。
- `topic` 可选 `linux`、`engineering`、`performance`。专题名称与介绍在 `src/config.ts` 中修改。
- `type` 可选 `original`（原创）、`translation`（译文）、`interpretation`（解读）。
- `modDatetime` 可选，记录内容更新时间；时间建议写明 `+08:00`。
- `featured: true` 可指定首页重点文章，未指定时使用最近文章。
- `ogImage` 可选，覆盖默认分享封面。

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

一本书使用一个介绍 Markdown，加若干章节 Markdown。

`src/content/books/my-book.md`：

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

`src/content/chapters/my-book/intro.md`：

```yaml
---
title: "第一章：开始"
slug: intro
book: my-book
order: 1
description: "本章简介。"
draft: false
---
## 本章内容

正文。
```

书籍地址为 `/books/my-book/`，章节地址为 `/books/my-book/intro/`。不同书籍可以使用相同章节 slug；同一本书中的章节 slug 和 order 必须唯一。新增第一本书后，首页会自动出现图书区块。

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
