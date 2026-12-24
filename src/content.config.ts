import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
const source = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  url: z.url().refine((value) => /^https?:\/\//.test(value), "来源必须使用 HTTP 或 HTTPS 链接"),
  kind: z.enum(["article", "book", "tutorial", "talk"]).default("article"),
  version: z.string().optional(),
  permission: z.string().optional(),
});
const posts = defineCollection({
  loader: glob({
    base: "./src/content/posts",
    pattern: "**/[^_]*.md",
    generateId: ({ data }) => String(data.slug),
  }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        description: z.string().min(1),
        slug: z.string().regex(/^[a-z0-9\u3400-\u9fff]+(?:[-/][a-z0-9\u3400-\u9fff]+)*$/),
        author: z.string().default("星陨"),
        pubDatetime: z.coerce.date(),
        modDatetime: z.coerce.date().optional(),
        draft: z.boolean().default(false),
        type: z.enum(["original", "translation", "interpretation"]).default("original"),
        tags: z.array(z.string()).default([]),
        source: source.optional(),
        ogImage: image().or(z.string()).optional(),
      })
      .superRefine((post, ctx) => {
        if (post.type !== "original" && !post.source)
          ctx.addIssue({ code: "custom", path: ["source"], message: "译文与解读请填写来源信息。" });
      }),
});
const books = defineCollection({
  loader: glob({
    base: "./src/content/books",
    pattern: "**/book.md",
    generateId: ({ data }) => String(data.slug),
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    author: z.string().default("星陨"),
    draft: z.boolean().default(false),
    status: z.enum(["updating", "completed"]).default("updating"),
    source: source.optional(),
  }),
});
const chapters = defineCollection({
  loader: glob({
    base: "./src/content/books",
    pattern: "**/chapters/**/index.md",
    generateId: ({ data }) => String(data.book) + "/" + String(data.slug),
  }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(""),
    book: z.string(),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    order: z.number().int().min(1),
    sectionSlug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .default("chapters"),
    draft: z.boolean().default(false),
  }),
});
const learning = defineCollection({
  loader: glob({ base: "./src/content/learning", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string().min(1),
    summary: z.string().trim().min(1).max(80),
    stage: z.string().min(1),
    stageOrder: z.number().int().min(1),
    order: z.number().int().min(1),
    status: z
      .enum(["planned", "watching", "in-progress", "paused", "settling", "completed", "frozen"])
      .default("planned"),
    topic: z.string().optional(),
    focus: z.string().trim().min(1).optional(),
    note: z.string().trim().min(1).optional(),
    parent: z.string().optional(),
    dateKind: z.enum(["started", "recorded"]).default("started"),
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    next: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});
export const collections = { posts, books, chapters, learning };
