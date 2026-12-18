import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js" && !f.name.endsWith(".txt"))
  .map((f) =>
    join(f.parentPath, f.name).replaceAll("\\", "/").slice("dist/".length),
  )
  .sort();
const hash = createHash("sha256");
for (const file of files)
  hash.update(file).update(readFileSync("dist/" + file));
const code = readFileSync("scripts/sw.js", "utf8");
writeFileSync(
  "dist/sw.js",
  "const assets=" +
    JSON.stringify(files) +
    ', version="' +
    hash.update(code).digest("hex").slice(0, 16) +
    '";\n' +
    code,
);
