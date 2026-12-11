const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("volume", {
  open: () => ipcRenderer.invoke("volume:open"),
  export: strength => ipcRenderer.invoke("volume:export", strength),
});
