// バージョンを上げて files.json を作り直す（使い方: node make-files.js 1.0.1）
const fs = require("fs");
const crypto = require("crypto");

const pack = JSON.parse(fs.readFileSync("package.json", "utf8"));
if (process.argv[2]) {
  pack.version = process.argv[2];
  fs.writeFileSync("package.json", JSON.stringify(pack, null, 2) + "\n");
}
const names = ["main.js", "live.js", "update.js", "preload.js", ...fs.readdirSync("src").sort().map((n) => "src/" + n)];
const files = {};
for (const name of names) {
  const data = fs.readFileSync(name);
  files[name] = { sha: crypto.createHash("sha256").update(data).digest("hex"), size: data.length };
}
// shell は、Electron本体や boot.js を変えたときだけ1つ増やす
fs.writeFileSync("files.json", JSON.stringify({ version: pack.version, shell: pack.shell, files }, null, 2) + "\n");
console.log(pack.version, names.length + "ファイル", Object.values(files).reduce((s, f) => s + f.size, 0) + "バイト");
