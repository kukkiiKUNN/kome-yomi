// GitHubを見て、変わったファイルだけを取ってくるところ
const { app, net } = require("electron");
const fs = require("fs");
const path = require("path");

const testSite = !app.isPackaged && process.env.KOMEYOMI_SITE;
const site = testSite || "https://raw.githubusercontent.com/kukkiiKUNN/kome-yomi/main/";

async function get(name) {
  const res = await net.fetch(site + name, { cache: "no-store" });
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const safeName = (name) => /^[\w-]+(\.[\w-]+)*(\/[\w-]+(\.[\w-]+)*)*$/.test(name);

async function update() {
  const { home, nowFile, badFile, newer, sha, readJson, dir, info } = global.code;
  const next = JSON.parse(await get("files.json"));
  if (!newer(next.version, info.version) || readJson(badFile, []).includes(next.version)) return { state: "latest" };
  // Electron本体が変わったときだけは、DMGを入れ直してもらう
  if (next.shell !== info.shell) return { state: "dmg", version: next.version };

  const names = Object.keys(next.files);
  if (!/^\d+\.\d+\.\d+$/.test(next.version) || !names.every(safeName)) throw new Error("files.json");
  const changed = names.filter((n) => next.files[n].sha !== info.files[n]?.sha);
  const result = { state: "ready", version: next.version, count: changed.length, size: changed.reduce((sum, n) => sum + next.files[n].size, 0) };
  if (readJson(nowFile, {}).version === next.version) return result;

  const temp = path.join(home, "temp");
  fs.rmSync(temp, { recursive: true, force: true });
  for (const name of names) {
    const data = changed.includes(name) ? await get(name) : fs.readFileSync(path.join(dir, name));
    if (sha(data) !== next.files[name].sha) throw new Error(`${name} がこわれています`);
    fs.mkdirSync(path.dirname(path.join(temp, name)), { recursive: true });
    fs.writeFileSync(path.join(temp, name), data);
  }
  // 全部そろってから入れかえる
  const place = path.join(home, next.version);
  fs.rmSync(place, { recursive: true, force: true });
  fs.renameSync(temp, place);
  fs.writeFileSync(nowFile, JSON.stringify(next));
  // 今のと新しいの以外は消す
  for (const old of fs.readdirSync(home)) {
    if (/^\d+\.\d+\.\d+$/.test(old) && old !== next.version && old !== info.version) fs.rmSync(path.join(home, old), { recursive: true, force: true });
  }
  return result;
}

module.exports = { update };
