import { mkdirSync, copyFileSync, writeFileSync, readFileSync } from "node:fs";

mkdirSync("docs", { recursive: true });
for (const file of [
  "index.html",
  "style.css",
  "app.js",
  "main.json",
  "v0.1.0-dev.json",
]) {
  copyFileSync("dist/" + file, "docs/" + file);
}
writeFileSync("docs/.nojekyll", "");
const licenses = ["@angular/core/LICENSE", "rxjs/LICENSE.txt", "tslib/LICENSE.txt"];
writeFileSync("docs/licenses.txt", licenses.map(path =>
  path + "\n" + readFileSync("node_modules/" + path, "utf8").trim()
).join("\n\n") + "\n");
