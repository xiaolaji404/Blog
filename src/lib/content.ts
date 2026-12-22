import { getCollection } from "astro:content";
export const postURL = (id: string) => `/posts/${id}/`;
export const bookURL = (id: string) => `/books/${id}/`;
export const chapterURL = (book: string, id: string) => `/books/${book}/${id.split("/").at(-1)}/`;
export const sectionURL = (book: string, section: string) => `/books/${book}/category/${section}/`;
export function chapterSection(chapter: { filePath?: string; data: { sectionSlug: string } }) {
  const parts = (chapter.filePath ?? "").split(/[\\/]/);
  const chaptersIndex = parts.lastIndexOf("chapters");
  const directory = chaptersIndex >= 0 ? parts[chaptersIndex + 1] : "章节";
  const title = directory.replace(/^\d+-/, "") || "章节";
  return { title, slug: chapter.data.sectionSlug };
}
export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Shanghai",
  }).format(date);
export async function getPosts() {
  return (await getCollection("posts"))
    .filter(
      (p) => import.meta.env.DEV || (!p.data.draft && p.data.pubDatetime.getTime() <= Date.now()),
    )
    .sort(
      (a, b) =>
        (b.data.modDatetime ?? b.data.pubDatetime).getTime() -
        (a.data.modDatetime ?? a.data.pubDatetime).getTime(),
    );
}
export async function getBooks() {
  return (await getCollection("books")).filter((b) => import.meta.env.DEV || !b.data.draft);
}
export async function getChapters(book: string) {
  return (await getCollection("chapters"))
    .filter((c) => c.data.book === book && (import.meta.env.DEV || !c.data.draft))
    .sort((a, b) => a.data.order - b.data.order);
}
