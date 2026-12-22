// The page layout owns h1; accommodate Markdown written with top-level headings.
export default function markdownHeadings() {
  const headings = [];
  return {
    name: "article-heading-levels",
    heading(node) {
      headings.push(node);
    },
    after(_root, context) {
      if (headings.some((node) => node.depth === 1)) {
        for (const node of headings) context.setField(node, "depth", Math.min(6, node.depth + 1));
      }
    },
  };
}
