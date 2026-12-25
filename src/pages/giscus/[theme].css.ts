import type { APIRoute, GetStaticPaths } from "astro";
import tokens from "../../styles/tokens.css?raw";
import styles from "../../styles/giscus.css?raw";
import handwritingFont from "../../../.astro/handwriting/regular.woff2?url";
import { giscusThemeCSS } from "../../lib/giscus-theme";

export const getStaticPaths: GetStaticPaths = () =>
  ["light", "dark"].map((theme) => ({ params: { theme } }));

export const GET: APIRoute = ({ params, site, url }) => {
  const font = new URL(handwritingFont, import.meta.env.DEV ? url.origin : site).href;
  return new Response(
    giscusThemeCSS(params.theme === "dark" ? "dark" : "light", tokens, styles, font),
    {
      headers: {
        "Content-Type": "text/css; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
};
