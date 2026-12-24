// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import markdownHeadings from "./scripts/markdown-headings.mjs";
import { satteri } from "@astrojs/markdown-satteri";
import { codeBlocks } from "./scripts/code-blocks.mjs";
import handwritingFonts from "./scripts/handwriting-fonts.mjs";
export default defineConfig({
  site: process.env.SITE_URL || "https://xiaolaji.site",
  trailingSlash: "always",
  integrations: [sitemap(), handwritingFonts()],
  markdown: {
    processor: satteri({ mdastPlugins: [markdownHeadings] }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
      langAlias: { python3: "python", golang: "go", docker: "dockerfile", k8s: "yaml" },
      transformers: [codeBlocks()],
    },
  },
});
