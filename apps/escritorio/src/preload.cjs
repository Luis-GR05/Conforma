const { contextBridge, ipcRenderer } = require("electron");

// Lo único que ve la web: avisar del estado de la jornada para la bandeja del sistema.
contextBridge.exposeInMainWorld("conformaEscritorio", {
  jornada: (state) => ipcRenderer.send("jornada", String(state)),
});
