const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlay', {
  onState: (f) => ipcRenderer.on('overlay-state', (_e, state) => f(state)),
  onImages: (f) => ipcRenderer.on('images', (_e, list) => f(list)),
  openImage: (file) => ipcRenderer.send('open-image', file),
  send: (text) => ipcRenderer.invoke('overlay-send', text),
});
