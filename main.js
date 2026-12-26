const { app, BrowserWindow, ipcMain, shell, screen, globalShortcut } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
let mainWindow;
let quranWindow;

function openQuranWindow() {
  if (quranWindow && !quranWindow.isDestroyed()) { quranWindow.show(); quranWindow.focus(); return; }
  quranWindow = new BrowserWindow({ width: 1000, height: 850, minWidth: 650, minHeight: 550, show: false, backgroundColor: "#081422", title: "القرآن الكريم — ساعة وذكر", autoHideMenuBar: true, webPreferences: { contextIsolation: true, nodeIntegration: false } });
  quranWindow.loadFile("quran.html");
  quranWindow.once("ready-to-show", () => { quranWindow.show(); quranWindow.focus(); });
  quranWindow.on("closed", () => { quranWindow = null; });
}

function attachToWindowsDesktop(hwnd, width, height) {
  if (process.platform !== "win32") return;
  // Ask Windows to create the wallpaper WorkerW, then parent this frameless
  // window behind the desktop icons. If the shell layout differs, fail safely.
  const ps = String.raw`
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class DesktopWallpaper {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string cls, string title);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string title);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc callback, IntPtr param);
  [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam, uint flags, uint timeout, out IntPtr result);
  [DllImport("user32.dll")] public static extern IntPtr SetParent(IntPtr child, IntPtr parent);
  [DllImport("user32.dll", EntryPoint="SetWindowLongPtrW")] public static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int index, IntPtr value);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr after, int x, int y, int cx, int cy, uint flags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int command);
}
'@
$hwnd = [IntPtr]::new([Int64]$args[0])
$width = [int]$args[1]; $height = [int]$args[2]
$progman = [DesktopWallpaper]::FindWindow("Progman", $null)
$result = [IntPtr]::Zero
[void][DesktopWallpaper]::SendMessageTimeout($progman, 0x052C, [IntPtr]::Zero, [IntPtr]::Zero, 0, 1000, [ref]$result)
$script:worker = [IntPtr]::Zero
$callback = [DesktopWallpaper+EnumWindowsProc]{
  param($top, $unused)
  $view = [DesktopWallpaper]::FindWindowEx($top, [IntPtr]::Zero, "SHELLDLL_DefView", $null)
  if ($view -ne [IntPtr]::Zero) {
    $script:worker = [DesktopWallpaper]::FindWindowEx([IntPtr]::Zero, $top, "WorkerW", $null)
    return $false
  }
  return $true
}
[void][DesktopWallpaper]::EnumWindows($callback, [IntPtr]::Zero)
if ($script:worker -eq [IntPtr]::Zero) { exit 2 }
[void][DesktopWallpaper]::SetParent($hwnd, $script:worker)
[void][DesktopWallpaper]::SetWindowLongPtr($hwnd, -16, [IntPtr]::new(0x50000000))
[void][DesktopWallpaper]::SetWindowPos($hwnd, [IntPtr]::Zero, 0, 0, $width, $height, 0x0010 -bor 0x0020 -bor 0x0040)
[void][DesktopWallpaper]::ShowWindow($hwnd, 5)
`;
  const child = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps, String(hwnd), String(width), String(height)], { windowsHide: true, stdio: "ignore" });
  child.on("error", () => {});
}

function createWindow() {
  const bounds = screen.getPrimaryDisplay().bounds;
  mainWindow = new BrowserWindow({
    x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height,
    show: false, frame: false, skipTaskbar: true, resizable: false,
    backgroundColor: "#081422", title: "ساعة وذكر",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false }
  });
  mainWindow.loadFile("index.html");
  mainWindow.once("ready-to-show", () => {
    mainWindow.showInactive();
    const handle = mainWindow.getNativeWindowHandle();
    const hwnd = handle.length >= 8 ? handle.readBigUInt64LE(0).toString() : String(handle.readUInt32LE(0));
    attachToWindowsDesktop(hwnd, bounds.width, bounds.height);
  });
  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key.toLowerCase() === "q" && input.control && input.shift) app.quit();
    // Ctrl+Shift+M raises the app temporarily so the user can access settings.
    if (input.key.toLowerCase() === "m" && input.control && input.shift) {
      mainWindow.setParentWindow(null);
      mainWindow.setSkipTaskbar(false);
      mainWindow.setBounds(screen.getPrimaryDisplay().bounds);
      mainWindow.focus();
    }
  });
  mainWindow.on("closed", () => { mainWindow = null; });
}
app.whenReady().then(() => {
  createWindow();
  globalShortcut.register("CommandOrControl+Alt+Q", openQuranWindow);
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("will-quit", () => globalShortcut.unregisterAll());
ipcMain.handle("open-quran", () => { openQuranWindow(); return true; });
ipcMain.handle("open-external", async (_event, url) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) await shell.openExternal(url);
});
ipcMain.handle("get-startup-setting", () => process.platform === "win32" ? app.getLoginItemSettings().openAtLogin : false);
ipcMain.handle("set-startup-setting", (_event, enabled) => {
  if (process.platform !== "win32" || !app.isPackaged) return { ok: false, message: "إعداد التشغيل التلقائي متاح بعد تثبيت التطبيق على ويندوز." };
  app.setLoginItemSettings({ openAtLogin: Boolean(enabled), path: app.getPath("exe") });
  return { ok: app.getLoginItemSettings().openAtLogin };
});
