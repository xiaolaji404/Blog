import { getCollection } from "astro:content";
export { chapterSection } from "./content-paths.mjs";
export const postURL = (id: string) => `/posts/${encodeURIComponent(id)}/`;
export const bookURL = (id: string) => `/books/${encodeURIComponent(id)}/`;
export const chapterURL = (book: string, id: string) =>
  `${bookURL(book)}${encodeURIComponent(id.split("/").at(-1)!)}/`;
export const sectionURL = (book: string, section: string) =>
  `${bookURL(book)}category/${encodeURIComponent(section)}/`;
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
    .filter((c) => c.id.split("/")[0] === book && (import.meta.env.DEV || !c.data.draft))
    .sort((a, b) => a.data.order - b.data.order);
}
