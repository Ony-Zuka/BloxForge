const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('forge', {
  pick: () => ipcRenderer.invoke('pick'),
  start: (...a) => ipcRenderer.invoke('start', ...a),
  input: (id, d) => ipcRenderer.send('input', id, d),
  resize: (id, c, r) => ipcRenderer.send('resize', id, c, r),
  stop: (id) => ipcRenderer.send('stop', id),
  onData: (f) => ipcRenderer.on('data', (_e, id, d) => f(id, d)),
  onExit: (f) => ipcRenderer.on('exit', (_e, id) => f(id)),
  onStatus: (f) => ipcRenderer.on('status', (_e, id, state) => f(id, state)),
  onTokens: (f) => ipcRenderer.on('tokens', (_e, id, t) => f(id, t)),
  saveVersion: (project) => ipcRenderer.invoke('save-version', project),
  restoreVersion: (project) => ipcRenderer.invoke('restore-version', project),
  onWorkers: (f) => ipcRenderer.on('workers', (_e, list) => f(list)),
  redoWorker: (name) => ipcRenderer.invoke('redo-worker', name),
  onPlan: (f) => ipcRenderer.on('plan', (_e, tasks, max) => f(tasks, max)),
  answerPlan: (ok) => ipcRenderer.send('plan-answer', ok),
  onSpawn: (f) => ipcRenderer.on('spawn', (_e, spec) => f(spec)),
  stats: (text) => ipcRenderer.invoke('stats', text),
  titleBar: (color, symbol) => ipcRenderer.send('title-bar', color, symbol),
  watchGame: (project) => ipcRenderer.send('watch-game', project),
  onGame: (f) => ipcRenderer.on('game', (_e, project, plan, spec) => f(project, plan, spec)),
});
