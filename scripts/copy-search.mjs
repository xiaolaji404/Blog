import { cpSync, mkdirSync, rmSync } from "node:fs";
import { resolve, sep } from "node:path";
const target = resolve("public/pagefind");
if (!target.startsWith(resolve("public") + sep)) throw new Error("搜索索引目录不正确。");
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync("dist/pagefind", target, { recursive: true });
