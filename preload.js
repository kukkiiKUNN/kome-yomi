const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("mac", {
  load: () => ipcRenderer.invoke("load"),
  save: (data) => ipcRenderer.send("save", data),
  start: (name, key) => ipcRenderer.send("start", name, key),
  stop: () => ipcRenderer.send("stop"),
  top: (yes) => ipcRenderer.send("top", yes),
  lang: (lang) => ipcRenderer.send("lang", lang),
  openKeyPage: () => ipcRenderer.send("keyPage"),
  openDmgPage: () => ipcRenderer.send("dmgPage"),
  version: () => ipcRenderer.invoke("version"),
  update: () => ipcRenderer.invoke("update"),
  restart: () => ipcRenderer.send("restart"),
  onLive: (fn) => ipcRenderer.on("live", (e, item) => fn(item)),
  onMenu: (fn) => ipcRenderer.on("menu", (e, name) => fn(name))
});
