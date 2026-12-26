const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("desktopApp", {
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
  openQuran: () => ipcRenderer.invoke("open-quran"),
  getStartupSetting: () => ipcRenderer.invoke("get-startup-setting"),
  setStartupSetting: (enabled) => ipcRenderer.invoke("set-startup-setting", enabled)
});
