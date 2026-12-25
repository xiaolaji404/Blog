/** Keep encoded/decoded Chinese paths and trailing slashes on the same discussion. */
export function discussionTerm(pathname: string): string {
  let decoded = pathname;
  try {
    decoded = decodeURI(pathname);
  } catch {
    // Preserve malformed escapes rather than breaking the reading page.
  }
  return decoded.replace(/\/+$/, "") + "/";
}

export function resolveCategory(data: unknown, name: string) {
  if (!data || typeof data !== "object") throw new Error("Invalid giscus configuration");
  const result = data as {
    repositoryId?: unknown;
    categories?: { id?: unknown; name?: unknown }[];
  };
  const category = Array.isArray(result.categories)
    ? result.categories.find((item) => item?.name === name)
    : undefined;
  if (
    typeof result.repositoryId !== "string" ||
    !result.repositoryId ||
    typeof category?.id !== "string" ||
    !category.id
  ) {
    throw new Error("Giscus repository or category is unavailable");
  }
  return { repoId: result.repositoryId, categoryId: category.id };
}
