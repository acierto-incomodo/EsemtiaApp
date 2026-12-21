const {
  app,
  BrowserWindow,
  Notification,
  ipcMain,
  dialog,
  shell
} = require("electron");
const path = require("node:path");
const log = require("electron-log/main");
const { autoUpdater } = require("electron-updater");

const HOME_URL = "https://almi.esemtia.net/";

const APP_ID = "com.stormgamesstudios.almi.esemtia";

const ASSETS_DIR = path.join(__dirname, "..", "assets");
const ICON_PATH = path.join(
  ASSETS_DIR,
  process.platform === "win32" ? "logo.ico" : "logo.png"
);

let mainWindow = null;
let isShowingOfflinePage = false;
let updateInterval = null;
let downloadProgress = null;
let notifiedUpdateVersion = null;

log.initialize();
log.transports.file.level = "info";

log.info("====================================");
log.info("Iniciando ALMI Desktop");
log.info("Versión:", app.getVersion());
log.info("Sistema:", process.platform);
log.info("Icono:", ICON_PATH);
log.info("====================================");

// Identificador de aplicación para Windows.
if (process.platform === "win32") {
  app.setAppUserModelId(APP_ID);
}

// ==========================================
// ACTUALIZACIONES AUTOMÁTICAS
// ==========================================

function configureUpdater() {
  if (!app.isPackaged) {
    log.info("Actualizaciones desactivadas en modo desarrollo.");
    return;
  }

  autoUpdater.logger = log;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  // Buscar actualizaciones.
  autoUpdater.on("checking-for-update", () => {
    log.info("Buscando actualizaciones...");
  });

  // Actualización disponible.
  autoUpdater.on("update-available", (info) => {
    log.info("Actualización disponible:", info.version);

    if (notifiedUpdateVersion === info.version) {
      return;
    }

    notifiedUpdateVersion = info.version;

    if (!Notification.isSupported()) {
      log.warn("Las notificaciones del sistema no están disponibles.");
      return;
    }

    try {
      const notification = new Notification({
        title: "Nueva actualización disponible",
        body: `Se está descargando la versión ${info.version} de ALMI Desktop.`,
        icon: ICON_PATH
      });

      notification.on("click", () => {
        if (!mainWindow || mainWindow.isDestroyed()) {
          return;
        }

        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }

        mainWindow.show();
        mainWindow.focus();
      });

      notification.on("failed", (_event, error) => {
        log.error("Falló la notificación de actualización:", error);
      });

      notification.show();
    } catch (error) {
      log.error("No se pudo mostrar la notificación de actualización:", error);
    }
  });

  // No hay actualizaciones.
  autoUpdater.on("update-not-available", (info) => {
    log.info("La aplicación está actualizada:", info.version);
  });

  // Progreso de descarga.
  autoUpdater.on("download-progress", (progress) => {
    if (Number.isFinite(progress.percent)) {
      downloadProgress = Math.max(0, Math.min(progress.percent / 100, 1));

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setProgressBar(downloadProgress, { mode: "normal" });
      }
    }

    log.info(
      `Descargando actualización: ${Math.round(progress.percent)}%`
    );
  });

  // Actualización descargada.
  autoUpdater.on("update-downloaded", async (info) => {
    downloadProgress = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setProgressBar(-1);
    }

    log.info("Actualización descargada:", info.version);

    if (!mainWindow || mainWindow.isDestroyed()) {
      autoUpdater.quitAndInstall();
      return;
    }

    try {
      const result = await dialog.showMessageBox(mainWindow, {
        type: "info",
        buttons: ["Reiniciar ahora", "Más tarde"],
        defaultId: 0,
        cancelId: 1,
        title: "Actualización disponible",
        message: `La versión ${info.version} está lista para instalarse.`,
        detail:
          "Se ha descargado una nueva versión de ALMI Desktop. " +
          "Reinicia la aplicación para completar la instalación."
      });

      if (result.response === 0) {
        autoUpdater.quitAndInstall();
      }
    } catch (error) {
      log.error("Error mostrando el diálogo de actualización:", error);
    }
  });

  // Errores del actualizador.
  autoUpdater.on("error", (error) => {
    downloadProgress = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setProgressBar(-1);
    }

    log.error("Error del actualizador:", error);
  });

  // Primera comprobación.
  setTimeout(() => {
    autoUpdater.checkForUpdates().catch((error) => {
      log.error("No se pudo comprobar actualizaciones:", error);
    });
  }, 8000);

  // Comprobar cada 6 horas.
  updateInterval = setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      autoUpdater.checkForUpdates().catch((error) => {
        log.error("Error comprobando actualizaciones:", error);
      });
    }
  }, 6 * 60 * 60 * 1000);

  log.info("Sistema de actualizaciones inicializado.");
}

// ==========================================
// PÁGINA SIN CONEXIÓN
// ==========================================

function showOfflinePage() {
  if (!mainWindow || mainWindow.isDestroyed() || isShowingOfflinePage) {
    return;
  }

  isShowingOfflinePage = true;

  log.warn("No se ha podido cargar ALMI.");
  log.info("Mostrando error.html");

  mainWindow.loadFile(
    path.join(__dirname, "error.html")
  ).catch((error) => {
    log.error("No se pudo abrir error.html:", error);
  });
}

// ==========================================
// CARGAR ALMI
// ==========================================

async function loadAlmi() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  isShowingOfflinePage = false;

  log.info("Conectando con:", HOME_URL);

  try {
    await mainWindow.loadURL(HOME_URL);

    log.info("ALMI cargado correctamente.");
  } catch (error) {
    log.error("Fallo al cargar ALMI:", error.message);

    showOfflinePage();
  }
}

// ==========================================
// VENTANA PRINCIPAL
// ==========================================

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,

    minWidth: 800,
    minHeight: 600,

    show: false,

    autoHideMenuBar: true,

    backgroundColor: "#08090b",

    // Icono de la aplicación.
    icon: ICON_PATH,

    webPreferences: {
      preload: path.join(__dirname, "preload.js"),

      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (downloadProgress !== null) {
    mainWindow.setProgressBar(downloadProgress, { mode: "normal" });
  }

  // Mostrar ventana cuando esté preparada.
  mainWindow.once("ready-to-show", () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  // Detectar errores de carga.
  mainWindow.webContents.on(
    "did-fail-load",
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      if (!isMainFrame || errorCode === -3) {
        return;
      }

      log.error(
        `Error de carga (${errorCode}): ${errorDescription}`,
        validatedURL
      );

      showOfflinePage();
    }
  );

  // Gestionar enlaces externos.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.startsWith("https://") ||
      url.startsWith("http://")
    ) {
      shell.openExternal(url).catch((error) => {
        log.error("No se pudo abrir el enlace externo:", error);
      });
    }

    return { action: "deny" };
  });

  // Evitar que la web navegue fuera del dominio de ALMI.
  mainWindow.webContents.on("will-navigate", (event, navigationUrl) => {
    if (navigationUrl.startsWith(HOME_URL)) {
      return;
    }

    event.preventDefault();

    if (
      navigationUrl.startsWith("https://") ||
      navigationUrl.startsWith("http://")
    ) {
      shell.openExternal(navigationUrl).catch((error) => {
        log.error("Error abriendo enlace:", error);
      });
    }
  });

  // Limpiar referencia al cerrar.
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  loadAlmi();
}

// ==========================================
// IPC
// ==========================================

ipcMain.handle("almi:retry", async () => {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  log.info("Reintentando conexión con ALMI...");

  await loadAlmi();
});

// ==========================================
// INICIO DE LA APLICACIÓN
// ==========================================

app.whenReady().then(() => {
  createWindow();

  configureUpdater();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// ==========================================
// CIERRE
// ==========================================

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  log.info("Cerrando ALMI Desktop.");

  if (updateInterval) {
    clearInterval(updateInterval);
    updateInterval = null;
  }
});