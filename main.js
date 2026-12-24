// アプリ本体：ウィンドウ、メニュー、設定の保存
const { app, BrowserWindow, Menu, ipcMain, shell, powerSaveBlocker, globalShortcut, screen, nativeImage } = require("electron");
const fs = require("fs");
const path = require("path");
const live = require("./live");
const { update } = require("./update");

const keyPage = "https://www.eulerstream.com/register";
const dmgPage = "https://github.com/kukkiiKUNN/kome-yomi/releases/latest";
const isMac = process.platform === "darwin";
let win = null;
let mini = null;
let awake = null;

// 保存するファイルは、この3つだけ
const names = { settings: "settings.json", people: "people.json", window: "window.json" };
const place = (name) => path.join(app.getPath("userData"), name);
const readFile = (name) => { try { return JSON.parse(fs.readFileSync(place(names[name]), "utf8")); } catch { return {}; } };
function saveFile(name, data) {
  fs.mkdirSync(app.getPath("userData"), { recursive: true });
  fs.writeFileSync(place(names[name]), JSON.stringify(data, null, 2), { mode: 0o600 });
}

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
  // 前に閉じたときの場所と大きさで開く。画面の外なら、まん中に出す
  const old = readFile("window");
  const seen = old.width && screen.getAllDisplays().some(({ workArea: a }) => old.x < a.x + a.width - 80 && old.x + old.width > a.x + 80 && old.y >= a.y - 10 && old.y < a.y + a.height - 80);
  const max = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: Math.min(1320, max.width),
    height: Math.min(840, max.height),
    ...(seen ? old : {}),
    minWidth: 860,
    minHeight: 560,
    title: "KomeYomi",
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 28, y: 32 },
    backgroundColor: "#151517",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      backgroundThrottling: false,
      autoplayPolicy: "no-user-gesture-required"
    }
  });
  win.loadFile(path.join(__dirname, "src", "index.html"));
  win.on("close", () => saveFile("window", win.getNormalBounds()));
  win.on("closed", () => { live.stop(); sleepOk(); win = null; mini?.close(); });
  win.webContents.on("did-finish-load", () => global.code?.ok());
  safe(win);
}

// 知らないページは開かせない
function safe(w) {
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-navigate", (e) => e.preventDefault());
}

// ゲームの上に浮く、小さい窓
function openMini() {
  if (mini) return;
  const area = screen.getPrimaryDisplay().workArea;
  const width = 480;
  mini = new BrowserWindow({
    width,
    height: 84,
    x: Math.round(area.x + (area.width - width) / 2),
    y: area.y + 8,
    frame: false,
    transparent: true,
    resizable: false,
    fullscreenable: false,
    hasShadow: false,
    show: false,
    ...(isMac ? { type: "panel" } : {}),
    webPreferences: { preload: path.join(__dirname, "preload.js"), backgroundThrottling: false }
  });
  mini.setAlwaysOnTop(true, "screen-saver");
  mini.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
  mini.loadFile(path.join(__dirname, "src", "mini.html"));
  // ゲームの操作をじゃましないように、選ばれた状態にしないで出す
  mini.once("ready-to-show", () => mini.showInactive());
  mini.on("closed", () => { mini = null; win?.webContents.send("miniOpen", false); });
  mini.webContents.on("did-finish-load", () => win?.webContents.send("miniOpen", true));
  safe(mini);
}

// 配信中はMacが勝手に寝ないようにする
function stayAwake() {
  if (awake === null) awake = powerSaveBlocker.start("prevent-app-suspension");
}
function sleepOk() {
  if (awake !== null) powerSaveBlocker.stop(awake);
  awake = null;
}

ipcMain.handle("load", (e, name) => (names[name] ? readFile(name) : {}));
ipcMain.on("save", (e, name, data) => names[name] && saveFile(name, data));

// 背景の画像
ipcMain.handle("loadBack", () => { try { return fs.readFileSync(place("back.jpg")); } catch { return null; } });
ipcMain.on("saveBack", (e, data) => (data ? fs.writeFileSync(place("back.jpg"), Buffer.from(data)) : fs.rmSync(place("back.jpg"), { force: true })));
// iPhoneの写真（HEIC）は、Macに変換してもらう
ipcMain.handle("readPhoto", async (e, file) => {
  try { return (await nativeImage.createThumbnailFromPath(file, { width: 2560, height: 2560 })).toJPEG(90); } catch { return null; }
});

// ミニ窓
ipcMain.on("mini", (e, yes) => (yes ? openMini() : mini?.close()));
ipcMain.on("sendMini", (e, data) => mini?.webContents.send("mini", data));
ipcMain.on("press", (e, name) => win?.webContents.send("menu", name));

// ゲーム中でも使えるショートカット
ipcMain.handle("keys", (e, yes) => {
  globalShortcut.unregisterAll();
  if (!yes) return true;
  const list = { "Control+Alt+P": "pause", "Control+Alt+Right": "skip" };
  return Object.entries(list).every(([key, name]) => globalShortcut.register(key, () => win?.webContents.send("menu", name)));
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
app.on("will-quit", () => globalShortcut.unregisterAll());
app.on("window-all-closed", () => app.quit());
