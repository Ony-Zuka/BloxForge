const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('forge', {
  pick: () => ipcRenderer.invoke('pick'),
  start: (...a) => ipcRenderer.invoke('start', ...a),
  input: (id, d) => ipcRenderer.send('input', id, d),
  resize: (id, c, r) => ipcRenderer.send('resize', id, c, r),
  stop: (id) => ipcRenderer.send('stop', id),
  onData: (f) => ipcRenderer.on('data', (_e, id, d) => f(id, d)),
  onExit: (f) => ipcRenderer.on('exit', (_e, id) => f(id)),
});
