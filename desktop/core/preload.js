const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("idcDesktop", {
  isDesktop: true,
  getInfo: () => ipcRenderer.invoke("idc:get-info"),
  getPrinters: () => ipcRenderer.invoke("idc:get-printers"),
  printSilent: (options) => ipcRenderer.invoke("idc:print-silent", options),
  reloadApp: (customUrl) => ipcRenderer.invoke("idc:reload-app", customUrl),
});
