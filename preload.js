const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("desktopApp", {
  openExternal: (url) => ipcRenderer.invoke("open-external", url)
});