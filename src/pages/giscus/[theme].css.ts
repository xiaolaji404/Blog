import type { APIRoute, GetStaticPaths } from "astro";
import tokens from "../../styles/tokens.css?raw";
import styles from "../../styles/giscus.css?raw";
import handwritingFont from "../../../.astro/handwriting/regular.woff2?url";

export const getStaticPaths: GetStaticPaths = () =>
  ["light", "dark"].map((theme) => ({ params: { theme } }));

export const GET: APIRoute = ({ params, site, url }) => {
  const [light, dark] = tokens.split(':root[data-theme="dark"]');
  const palette = params.theme === "dark" ? `${light}:root${dark}` : light;
  const font = new URL(handwritingFont, import.meta.env.DEV ? url.origin : site).href;
  return new Response(
    `/* LXGW WenKai / OFL-1.1: see /fonts/OFL.txt */
@font-face {
  font-family: "LXGW WenKai";
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url("${font}") format("woff2");
}
${palette}\n${styles}`,
    {
      headers: {
        "Content-Type": "text/css; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
};
