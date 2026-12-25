import { readFile, readdir, mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import subsetFont from "subset-font";

const textFile = /\.(?:astro|md|ts|css|svg)$/;
const sourceFont = (weight) =>
  fileURLToPath(
    import.meta.resolve(`@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-${weight}-normal.woff2`),
  );

export async function collectFontCharacters(directory) {
  let text = Array.from({ length: 95 }, (_, index) => String.fromCodePoint(index + 32)).join("");
  text += "搜索正在加载没有找到条相关结果更多清除全部上一篇下一篇年月日今天…←↑→↓↗✦✳";
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(file);
      else if (textFile.test(entry.name)) text += await readFile(file, "utf8");
    }
  }
  await walk(directory);
  return [...new Set(text)].sort().join("");
}

export async function prepareHandwritingFonts(root) {
  const directory = path.join(root, ".astro/handwriting");
  const text = await collectFontCharacters(path.join(root, "src"));
  // Use the pinned package's 500/700 files for the reading and heading faces.
  const regular = await readFile(sourceFont(500));
  const medium = await readFile(sourceFont(700));
  const hash = createHash("sha256")
    .update(await readFile(fileURLToPath(import.meta.url)))
    .update(text)
    .update(regular)
    .update(medium)
    .digest("hex");
  try {
    const cached = JSON.parse(await readFile(path.join(directory, "manifest.json"), "utf8"));
    if (cached.hash === hash) {
      await Promise.all(
        ["fonts.css", "regular.woff2", "medium.woff2"].map((file) =>
          access(path.join(directory, file)),
        ),
      );
      return cached;
    }
  } catch {}

  const options = { targetFormat: "woff2", preserveNameIds: [13, 14] };
  const regularSubset = await subsetFont(regular, text, options);
  const mediumSubset = await subsetFont(medium, text, options);
  const manifest = {
    hash,
    characters: [...text].length,
    regularBytes: regularSubset.length,
    mediumBytes: mediumSubset.length,
  };
  const css = `/* LXGW WenKai / OFL-1.1: see /fonts/OFL.txt */
@font-face {
  font-family: "LXGW WenKai";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("./regular.woff2") format("woff2");
}
@font-face {
  font-family: "LXGW WenKai";
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url("./medium.woff2") format("woff2");
}
`;
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "regular.woff2"), regularSubset);
  await writeFile(path.join(directory, "medium.woff2"), mediumSubset);
  await writeFile(path.join(directory, "fonts.css"), css);
  await writeFile(path.join(directory, "manifest.json"), JSON.stringify(manifest));
  return manifest;
}

/** Generate local, content-sized fonts before Vite resolves styles, including in dev. */
export default function handwritingFonts() {
  let root;
  let timer;
  let pending = Promise.resolve();
  const prepare = () =>
    (pending = pending.catch(() => {}).then(() => prepareHandwritingFonts(root)));
  return {
    name: "handwriting-fonts",
    hooks: {
      "astro:config:setup": async ({ config }) => {
        root = fileURLToPath(config.root);
        await prepare();
      },
      "astro:server:setup": ({ server, logger }) => {
        server.watcher.on("all", (_event, file) => {
          const relative = path.relative(path.join(root, "src"), file);
          if (
            relative === ".." ||
            relative.startsWith(".." + path.sep) ||
            path.isAbsolute(relative) ||
            !textFile.test(file)
          )
            return;
          clearTimeout(timer);
          timer = setTimeout(() => prepare().catch((error) => logger.error(error.message)), 200);
        });
      },
      "astro:server:done": () => clearTimeout(timer),
    },
  };
}
