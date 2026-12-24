const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("mac", {
  load: (name) => ipcRenderer.invoke("load", name),
  save: (name, data) => ipcRenderer.send("save", name, data),
  loadBack: () => ipcRenderer.invoke("loadBack"),
  saveBack: (data) => ipcRenderer.send("saveBack", data),
  readPhoto: (file) => ipcRenderer.invoke("readPhoto", webUtils.getPathForFile(file)),
  keys: (yes) => ipcRenderer.invoke("keys", yes),
  mini: (yes) => ipcRenderer.send("mini", yes),
  sendMini: (data) => ipcRenderer.send("sendMini", data),
  onMini: (fn) => ipcRenderer.on("mini", (e, data) => fn(data)),
  onMiniOpen: (fn) => ipcRenderer.on("miniOpen", (e, yes) => fn(yes)),
  press: (name) => ipcRenderer.send("press", name),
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
