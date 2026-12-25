// Imported only in development: HTTPS giscus cannot fetch HTTP localhost resources.
import tokens from "../styles/tokens.css?raw";
import styles from "../styles/giscus.css?raw";
import font from "../../.astro/handwriting/regular.woff2?inline";
import { giscusThemeCSS } from "../lib/giscus-theme";

export function previewTheme(theme: "light" | "dark", width: number) {
  // Keep the preview aligned when browser emulation retains a larger iframe viewport.
  const size = `html, body { width: ${Math.floor(width)}px; max-width: 100%; }`;
  return (
    "data:text/css;charset=utf-8," +
    encodeURIComponent(giscusThemeCSS(theme, tokens, styles, font) + size)
  );
}
