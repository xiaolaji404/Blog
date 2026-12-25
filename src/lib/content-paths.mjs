/** @param {string} entry File path relative to the collection directory. */
export function contentDirectory(entry) {
  const directory = entry.replaceAll("\\", "/").split("/").at(-2);
  if (!directory || directory === "." || directory === "..") {
    throw new Error("请将文章放在独立目录中，例如 my-post/index.md。");
  }
  return directory;
}

/** @param {string} entry Chapter path relative to src/content/books. */
export function chapterDirectoryId(entry) {
  const parts = entry.replaceAll("\\", "/").split("/");
  if (parts[1] !== "chapters" || parts.length < 4) {
    throw new Error("请将章节放在书籍目录下，例如 my-book/chapters/intro/index.md。");
  }
  return parts[0] + "/" + contentDirectory(entry);
}

/** @param {{ filePath?: string }} chapter */
export function chapterSection(chapter) {
  const parts = (chapter.filePath ?? "").split(/[\\/]/);
  const index = parts.lastIndexOf("chapters");
  const directory = index >= 0 && index + 1 < parts.length - 2 ? parts[index + 1] : "chapters";
  return {
    title: directory === "chapters" ? "章节" : directory.replace(/^\d+-/, "") || "章节",
    id: directory,
  };
}
