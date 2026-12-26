const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600,
    show: false, fullscreen: true, autoHideMenuBar: true,
    backgroundColor: "#0b1220", title: "ساعة وذكر",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false }
  });
  mainWindow.loadFile("index.html");
  mainWindow.once("ready-to-show", () => mainWindow.show());

  // F11 toggles fullscreen, Esc exits fullscreen, Ctrl+Shift+Q quits.
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    } else if (input.key === "Escape" && mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
    } else if (input.key.toLowerCase() === "q" && input.control && input.shift) {
      app.quit();
    }
  });
  mainWindow.on("closed", () => { mainWindow = null; });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });

ipcMain.handle("open-external", async (_event, url) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) await shell.openExternal(url);
});
ipcMain.handle("get-startup-setting", () => process.platform === "win32" ? app.getLoginItemSettings().openAtLogin : false);
ipcMain.handle("set-startup-setting", (_event, enabled) => {
  if (process.platform !== "win32" || !app.isPackaged) {
    return { ok: false, message: "إعداد التشغيل التلقائي متاح بعد تثبيت التطبيق على ويندوز." };
  }
  app.setLoginItemSettings({ openAtLogin: Boolean(enabled), path: app.getPath("exe") });
  return { ok: app.getLoginItemSettings().openAtLogin };
});
