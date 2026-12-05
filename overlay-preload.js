const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlay', {
  onState: (f) => ipcRenderer.on('overlay-state', (_e, state) => f(state)),
  send: (text) => ipcRenderer.invoke('overlay-send', text),
});
