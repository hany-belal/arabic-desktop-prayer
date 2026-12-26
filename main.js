const { app, BrowserWindow, ipcMain, shell, screen } = require("electron");
const path = require("path");
let mainWindow;

function createWindow() {
  const bounds = screen.getPrimaryDisplay().bounds;
  mainWindow = new BrowserWindow({
    x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height,
    show: false, frame: false, transparent: false, skipTaskbar: true,
    alwaysOnTop: false, backgroundColor: "#081422", title: "ساعة وذكر",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false }
  });
  mainWindow.loadFile("index.html");
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    // Wallpaper-style layer: stays behind regular application windows.
    mainWindow.setAlwaysOnBottom(true);
  });
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") {
      event.preventDefault();
      mainWindow.setAlwaysOnTop(false);
      mainWindow.setAlwaysOnBottom(!mainWindow.isAlwaysOnBottom());
    } else if (input.key === "Escape") {
      mainWindow.setAlwaysOnBottom(true);
    } else if (input.key.toLowerCase() === "q" && input.control && input.shift) {
      app.quit();
    }
  });
  mainWindow.on("closed", () => { mainWindow = null; });
}
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
ipcMain.handle("open-external", async (_event, url) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) await shell.openExternal(url);
});
ipcMain.handle("get-startup-setting", () => process.platform === "win32" ? app.getLoginItemSettings().openAtLogin : false);
ipcMain.handle("set-startup-setting", (_event, enabled) => {
  if (process.platform !== "win32" || !app.isPackaged) return { ok: false, message: "إعداد التشغيل التلقائي متاح بعد تثبيت التطبيق على ويندوز." };
  app.setLoginItemSettings({ openAtLogin: Boolean(enabled), path: app.getPath("exe") });
  return { ok: app.getLoginItemSettings().openAtLogin };
});
