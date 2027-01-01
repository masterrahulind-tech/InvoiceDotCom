const { app, BrowserWindow, ipcMain, shell, Menu } = require("electron");
const fs = require("fs");
const path = require("path");

function loadServiceConfig() {
  const bundledPath = path.join(__dirname, "service-config.json");
  if (fs.existsSync(bundledPath)) {
    return JSON.parse(fs.readFileSync(bundledPath, "utf8"));
  }
  const serviceId = process.env.IDC_SERVICE || "restro-pos";
  const devPath = path.join(__dirname, "..", "services", serviceId, "service.json");
  return JSON.parse(fs.readFileSync(devPath, "utf8"));
}

const SERVICE = loadServiceConfig();
let mainWindow = null;

function getTargetUrl(customUrl) {
  if (customUrl && /^https?:\/\//i.test(customUrl)) return customUrl;
  const base = (process.env.IDC_DESKTOP_URL || SERVICE.baseUrl || "https://idc.saveragraphics.com").replace(/\/$/, "");
  const startPath = SERVICE.startPath || "/restaurant/pos";
  return `${base}${startPath}`;
}

function createWindow() {
  const iconPath = path.join(__dirname, "..", "services", SERVICE.serviceId, "icon.ico");
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: SERVICE.minWidth || 1024,
    minHeight: SERVICE.minHeight || 680,
    title: SERVICE.windowTitle || SERVICE.productName,
    backgroundColor: SERVICE.bgColor || "#100f23",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      partition: `persist:idc-${SERVICE.serviceId}`,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Remove default menu bar for clean POS kiosk feel while keeping F11/Ctrl+R shortcuts
  Menu.setApplicationMenu(null);

  const targetUrl = getTargetUrl();
  mainWindow.loadURL(targetUrl);

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, _desc, validatedURL) => {
    if (errorCode !== -3 && validatedURL && !validatedURL.startsWith("file://")) {
      mainWindow.loadFile(path.join(__dirname, "offline.html"));
    }
  });

  // Open WhatsApp, external links, or Google Maps in system browser; keep app/OAuth inside
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://wa.me") || url.startsWith("https://api.whatsapp.com")) {
      shell.openExternal(url);
      return { action: "deny" };
    }
    const baseHost = new URL(getTargetUrl()).host;
    try {
      const parsed = new URL(url);
      if (parsed.host === baseHost || parsed.host.endsWith("accounts.google.com")) {
        return { action: "allow" };
      }
    } catch {
      return { action: "deny" };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    ipcMain.handle("idc:get-info", () => ({
      serviceId: SERVICE.serviceId,
      productName: SERVICE.productName,
      version: SERVICE.version,
      platform: process.platform,
    }));

    ipcMain.handle("idc:get-printers", async () => {
      if (!mainWindow) return [];
      const printers = await mainWindow.webContents.getPrintersAsync();
      return printers.map((p) => ({
        name: p.name,
        displayName: p.displayName || p.name,
        isDefault: Boolean(p.isDefault),
        status: p.status,
      }));
    });

    ipcMain.handle("idc:print-silent", async (_event, options = {}) => {
      if (!mainWindow) return { ok: false, error: "No active window" };
      return new Promise((resolve) => {
        mainWindow.webContents.print(
          {
            silent: Boolean(options.silent ?? true),
            printBackground: true,
            deviceName: options.deviceName || undefined,
            margins: { marginType: "none" },
          },
          (success, failureReason) => {
            resolve({ ok: success, error: failureReason || null });
          }
        );
      });
    });

    ipcMain.handle("idc:reload-app", (_event, customUrl) => {
      if (mainWindow) {
        mainWindow.loadURL(getTargetUrl(customUrl));
      }
    });

    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
