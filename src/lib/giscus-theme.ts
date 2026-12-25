export function giscusThemeCSS(
  theme: "light" | "dark",
  tokens: string,
  styles: string,
  font: string,
) {
  const [light, dark] = tokens.split(':root[data-theme="dark"]');
  const palette = theme === "dark" ? `${light}:root${dark}` : light;
  return `/* LXGW WenKai / OFL-1.1: see /fonts/OFL.txt */
@font-face {
  font-family: "LXGW WenKai";
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url("${font}") format("woff2");
}
${palette}\n${styles}`;
}
