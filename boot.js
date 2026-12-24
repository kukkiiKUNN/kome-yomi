// 最初に動くところ。アプリに入っているコードと、GitHubから取ったコードの新しいほうを使う
const { app } = require("electron");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const mine = require("./files.json");
const home = path.join(app.getPath("userData"), "code");
const nowFile = path.join(home, "now.json");
const tryFile = path.join(home, "trying.json");
const badFile = path.join(home, "bad.json");

const readJson = (file, none) => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return none; } };
const sha = (data) => crypto.createHash("sha256").update(data).digest("hex");

// a のほうが b より新しいか
function newer(a, b) {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

// ファイルが全部そろっていて、こわれていないか
function allGood(dir, info) {
  try {
    return Object.entries(info.files).every(([name, f]) => sha(fs.readFileSync(path.join(dir, name))) === f.sha);
  } catch { return false; }
}

function pick() {
  const next = readJson(nowFile, null);
  if (!next || !newer(next.version, mine.version) || next.shell !== mine.shell) return null;
  const bad = readJson(badFile, []);
  // 前に起動できなかったバージョンは使わない
  if (readJson(tryFile, null) === next.version) {
    fs.writeFileSync(badFile, JSON.stringify([...bad, next.version]));
    fs.rmSync(tryFile, { force: true });
    return null;
  }
  const dir = path.join(home, next.version);
  return !bad.includes(next.version) && allGood(dir, next) ? { dir, info: next } : null;
}

const code = { home, nowFile, badFile, newer, sha, readJson, dir: __dirname, info: mine, ok() { fs.rmSync(tryFile, { force: true }); } };
global.code = code;

const got = pick();
if (got) {
  fs.writeFileSync(tryFile, JSON.stringify(got.info.version));
  Object.assign(code, got);
  try {
    require(path.join(got.dir, "main.js"));
  } catch (e) {
    console.error(e);
    app.relaunch();
    app.exit();
  }
} else {
  require("./main.js");
}
