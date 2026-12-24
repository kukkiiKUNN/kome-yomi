// アプリ本体：ウィンドウ、メニュー、設定の保存
const { app, BrowserWindow, Menu, ipcMain, shell, powerSaveBlocker } = require("electron");
const fs = require("fs");
const path = require("path");
const live = require("./live");
const { update } = require("./update");

const keyPage = "https://www.eulerstream.com/register";
const dmgPage = "https://github.com/kukkiiKUNN/kome-yomi/releases/latest";
const isMac = process.platform === "darwin";
let win = null;
let awake = null;

const file = () => path.join(app.getPath("userData"), "settings.json");

const menuText = {
  ja: { edit: "編集", undo: "取り消す", redo: "やり直す", cut: "カット", copy: "コピー", paste: "ペースト", all: "すべてを選択", read: "読み上げ", pause: "一時停止／再開", skip: "次へとばす", clear: "待ちを全部消す", window: "ウインドウ", about: "KomeYomiについて", hide: "KomeYomiを隠す", quit: "KomeYomiを終了", min: "しまう", close: "閉じる" },
  en: { edit: "Edit", undo: "Undo", redo: "Redo", cut: "Cut", copy: "Copy", paste: "Paste", all: "Select All", read: "Reading", pause: "Pause / Resume", skip: "Skip", clear: "Clear Queue", window: "Window", about: "About KomeYomi", hide: "Hide KomeYomi", quit: "Quit KomeYomi", min: "Minimize", close: "Close" },
  zh: { edit: "编辑", undo: "撤销", redo: "重做", cut: "剪切", copy: "拷贝", paste: "粘贴", all: "全选", read: "朗读", pause: "暂停／继续", skip: "跳过", clear: "清空队列", window: "窗口", about: "关于KomeYomi", hide: "隐藏KomeYomi", quit: "退出KomeYomi", min: "最小化", close: "关闭" }
};

function makeMenu(lang) {
  const t = menuText[lang] || menuText.ja;
  const send = (name) => () => win?.webContents.send("menu", name);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: "KomeYomi", submenu: [
      { role: "about", label: t.about }, { type: "separator" },
      { role: "hide", label: t.hide }, { role: "quit", label: t.quit }
    ] },
    { label: t.edit, submenu: [
      { role: "undo", label: t.undo }, { role: "redo", label: t.redo }, { type: "separator" },
      { role: "cut", label: t.cut }, { role: "copy", label: t.copy }, { role: "paste", label: t.paste }, { role: "selectAll", label: t.all }
    ] },
    { label: t.read, submenu: [
      { label: t.pause, accelerator: "CmdOrCtrl+P", click: send("pause") },
      { label: t.skip, accelerator: "CmdOrCtrl+]", click: send("skip") },
      { label: t.clear, accelerator: "CmdOrCtrl+K", click: send("clear") }
    ] },
    { label: t.window, submenu: [{ role: "minimize", label: t.min }, { role: "close", label: t.close }] }
  ]));
}

function openWindow() {
  win = new BrowserWindow({
    width: 1040,
    height: 720,
    minWidth: 860,
    minHeight: 560,
    title: "KomeYomi",
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 20, y: 22 },
    vibrancy: "sidebar",
    backgroundColor: isMac ? "#00000000" : "#e9ebf0",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      backgroundThrottling: false,
      autoplayPolicy: "no-user-gesture-required"
    }
  });
  win.loadFile(path.join(__dirname, "src", "index.html"));
  win.on("closed", () => { live.stop(); sleepOk(); win = null; });
  win.webContents.on("did-finish-load", () => global.code?.ok());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
}

// 配信中はMacが勝手に寝ないようにする
function stayAwake() {
  if (awake === null) awake = powerSaveBlocker.start("prevent-app-suspension");
}
function sleepOk() {
  if (awake !== null) powerSaveBlocker.stop(awake);
  awake = null;
}

ipcMain.handle("load", () => {
  try { return JSON.parse(fs.readFileSync(file(), "utf8")); } catch { return {}; }
});
ipcMain.on("save", (e, data) => {
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify(data, null, 2), { mode: 0o600 });
});
ipcMain.on("start", (e, name, key) => {
  stayAwake();
  live.start(name, key, (item) => win?.webContents.send("live", item));
});
ipcMain.on("stop", () => { live.stop(); sleepOk(); });
ipcMain.on("top", (e, yes) => win?.setAlwaysOnTop(yes));
ipcMain.on("lang", (e, lang) => makeMenu(lang));
ipcMain.on("keyPage", () => shell.openExternal(keyPage));
ipcMain.on("dmgPage", () => shell.openExternal(dmgPage));
ipcMain.on("restart", () => { app.relaunch(); app.quit(); });
ipcMain.handle("version", () => global.code?.info.version || app.getVersion());
ipcMain.handle("update", async () => {
  try { return await update(); } catch (e) { console.error(e.message); return { state: "error" }; }
});

if (!app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => { win?.show(); win?.focus(); });

app.whenReady().then(() => {
  makeMenu("ja");
  openWindow();
  app.on("activate", () => { if (!win) openWindow(); });
});
app.on("window-all-closed", () => app.quit());
