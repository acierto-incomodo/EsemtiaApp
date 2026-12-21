const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("almiDesktop", {
  retry: () => ipcRenderer.invoke("almi:retry")
});
