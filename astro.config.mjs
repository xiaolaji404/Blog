// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import markdownHeadings from "./scripts/markdown-headings.mjs";
import { satteri } from "@astrojs/markdown-satteri";
export default defineConfig({
  site: process.env.SITE_URL || "https://xiaolaji.site",
  trailingSlash: "always",
  integrations: [sitemap()],
  markdown: {
    processor: satteri({ mdastPlugins: [markdownHeadings] }),
    shikiConfig: { themes: { light: "github-light", dark: "github-dark" }, defaultColor: false },
  },
});
