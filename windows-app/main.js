const { app, BrowserWindow, Tray, Menu, nativeImage } = require("electron");
const path = require("path");

const APP_URL = "https://printbee.mutiplexrd.com";
let mainWindow = null;
let tray = null;
const widgetWindows = {};

function createMainWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    title: "Print Bee — Control de Procesos",
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadURL(APP_URL);
  mainWindow.on("close", (e) => {
    if (!app.isQuiting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

function toggleWidget(name, file, width, height) {
  const existing = widgetWindows[name];
  if (existing && !existing.isDestroyed()) {
    existing.close();
    delete widgetWindows[name];
    return;
  }

  const win = new BrowserWindow({
    width,
    height,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadFile(path.join(__dirname, "widgets", file));
  win.on("closed", () => {
    delete widgetWindows[name];
  });
  widgetWindows[name] = win;
}

function createTray() {
  const iconPath = path.join(__dirname, "icon.png");
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip("Print Bee — Procesos y Widgets");

  const contextMenu = Menu.buildFromTemplate([
    { label: "Abrir Print Bee", click: () => createMainWindow() },
    { type: "separator" },
    {
      label: "Widget 1: Resumen (Órdenes y Alertas)",
      click: () => toggleWidget("summary", "summary.html", 260, 190),
    },
    {
      label: "Widget 2: Órdenes Activas",
      click: () => toggleWidget("orders", "orders.html", 340, 240),
    },
    {
      label: "Widget 3: Capacidad y Máquinas",
      click: () => toggleWidget("capacity", "capacity.html", 320, 145),
    },
    { type: "separator" },
    {
      label: "Salir",
      click: () => {
        app.isQuiting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on("double-click", () => createMainWindow());
}

app.whenReady().then(() => {
  createTray();
  createMainWindow();
  // Open Summary widget by default on desktop
  toggleWidget("summary", "summary.html", 260, 190);
});

app.on("window-all-closed", (e) => {
  e.preventDefault();
});
