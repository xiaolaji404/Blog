# Markdown 写作指南

## 一篇博客

```yaml
---
title: "一次问题排查"
description: "问题表现、排查过程与最终处理方式。"
pubDatetime: 2026-12-22T10:00:00+08:00
type: original
tags: ["Linux", "排障"]
draft: false
---
```

正文建议从二级标题（`##`）开始；已有的一级标题会在构建时自动降一级，页面标题由文章信息生成。正文使用普通 Markdown。每篇博客都放在自己的目录中，Markdown 和图片、附件保持同级，例如 `src/content/posts/incident-notes/index.md` 与 `src/content/posts/incident-notes/image.png`，图片用 `![说明](./image.png)` 引用。

- 文章网址自动使用 Markdown 所在的上一级目录名，例如上述文章对应 `/posts/incident-notes/`，不需要在文章头部填写链接字段。标题和 Markdown 文件名不影响网址，重命名文章目录会改变网址；目录名可以包含中文。同一篇文章目录只放一份正文 Markdown，编辑备注可使用以下划线开头的文件名。
- 可以使用分类目录，例如 `src/content/posts/docker/incident-notes/index.md` 仍对应 `/posts/incident-notes/`。不同分类中的文章目录名也不能重复，校验会阻止链接冲突。
- `pnpm run new -- "一次问题排查"` 会自动创建 `src/content/posts/一次问题排查/index.md`。标题中的空白和标点会转换为连字符；需要自定目录名时使用 `--dir incident-notes`。
- `type` 可选 `original`（原创）、`translation`（译文）、`interpretation`（解读）。
- `modDatetime` 可选，记录内容更新时间；时间建议写明 `+08:00`。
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
order: 1
description: "本章简介。"
draft: false
---
## 本章内容

正文。
```

一本书的所有内容都放在同一个目录下：`src/content/books/my-book/book.md`、`src/content/books/my-book/chapters/01-basics/01-intro/index.md` 以及章节资源。书籍地址自动使用书籍目录名，为 `/books/my-book/`；章节地址自动使用正文的上一级目录名，为 `/books/my-book/01-intro/`；分组页自动使用 `chapters/` 下的一级目录名，为 `/books/my-book/category/01-basics/`。左侧一级分组标题会去掉目录名的数字前缀，但网址保留完整目录名。章节归属根据书籍目录自动识别，不需要额外填写。章节图片使用相对路径，例如 `![架构图](./architecture.png)`。

同一本书内的章节目录名不能重复，不同书籍可以有同名章节。未分组的章节也可放在 `chapters/intro/index.md`，统一归入“章节”分组。重命名书籍、分组或章节目录会改变对应网址，发布后应保持目录名稳定。

### 章节顺序

章节导航不依赖文件名排序，而是由 frontmatter 明确控制：

```yaml
order: 2
```

一级分组由目录层级决定；章节加载顺序只由 `order` 控制。目录名中的 `01`、`02` 不参与网站排序，但会作为目录名的一部分出现在网址中。调整章节顺序时只需要修改 frontmatter 的 `order`，无需重命名目录。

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
