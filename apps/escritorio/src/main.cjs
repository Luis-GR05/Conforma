const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

/** Dirección de la web de Conforma, fijada al compilar (config.json) o con CONFORMA_URL. */
function siteUrl() {
  const fromEnv = process.env.CONFORMA_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "config.json"), "utf8")).url.replace(/\/+$/, "");
  } catch {
    return "http://localhost:3000";
  }
}

const SITE = siteUrl();
const ORIGIN = new URL(SITE).origin;
const ICON = path.join(__dirname, "icono.png");
const TRAY_ICON = path.join(__dirname, process.platform === "darwin" ? "bandejaTemplate.png" : "bandeja.png");
const STATES = {
  off: "Sin jornada abierta",
  working: "Jornada en curso",
  pause: "Jornada en pausa",
  travel: "Desplazamiento en curso",
};

let win = null;
let tray = null;
let quitting = false;
let journey = "off";

if (!app.requestSingleInstanceLock()) app.quit();

function show() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 800,
    minWidth: 380,
    minHeight: 600,
    title: "Conforma",
    icon: ICON,
    backgroundColor: "#fafafa",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      // La jornada sigue contando con la ventana oculta en la bandeja.
      backgroundThrottling: false,
    },
  });

  win.loadURL(`${SITE}/app`);
  win.once("ready-to-show", () => {
    if (!process.argv.includes("--oculta")) win.show();
  });

  // Fuera de la web de Conforma, los enlaces se abren en el navegador.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== ORIGIN) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });
  win.webContents.on("did-fail-load", (_event, code, _desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3) win.loadFile(path.join(__dirname, "sin-conexion.html"), { query: { volver: url || `${SITE}/app` } });
  });

  // Cerrar la ventana no cierra la app: queda en la bandeja mientras haya jornada.
  win.on("close", (event) => {
    if (quitting) return;
    event.preventDefault();
    win.hide();
    if (process.platform === "darwin") app.dock?.hide();
  });
  win.on("show", () => {
    if (process.platform === "darwin") void app.dock?.show();
  });
  win.on("closed", () => {
    win = null;
  });
}

function updateTray() {
  if (!tray) return;
  tray.setToolTip(`Conforma · ${STATES[journey] ?? STATES.off}`);
  const autostart = app.getLoginItemSettings().openAtLogin;
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: STATES[journey] ?? STATES.off, enabled: false },
      { type: "separator" },
      { label: "Abrir Conforma", click: show },
      {
        label: "Abrir al iniciar el equipo",
        type: "checkbox",
        checked: autostart,
        click: (item) => {
          app.setLoginItemSettings({ openAtLogin: item.checked, args: ["--oculta"] });
          updateTray();
        },
      },
      { type: "separator" },
      {
        label: "Salir",
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]),
  );
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(TRAY_ICON));
  tray.on("click", show);
  updateTray();
}

ipcMain.on("jornada", (event, state) => {
  if (event.senderFrame?.origin !== ORIGIN || !(state in STATES)) return;
  journey = state;
  updateTray();
});

app.on("second-instance", show);
app.on("activate", show);
app.on("before-quit", () => {
  quitting = true;
});
app.on("window-all-closed", () => {
  // Se queda en la bandeja; solo «Salir» la cierra.
});

app.whenReady().then(() => {
  app.setAppUserModelId("es.conforma.escritorio");
  // La primera vez se apunta sola para abrir con el equipo; luego manda lo que elija la persona.
  const flag = path.join(app.getPath("userData"), "inicio-configurado");
  if (!fs.existsSync(flag)) {
    app.setLoginItemSettings({ openAtLogin: true, args: ["--oculta"] });
    fs.writeFileSync(flag, "1");
  }
  Menu.setApplicationMenu(null);
  createTray();
  createWindow();
});
