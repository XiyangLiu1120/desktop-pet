const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('petHost', {
  on: (name, f) => ipcRenderer.on(name, (_, ...a) => f(...a)),
  hit: on => ipcRenderer.send('hit', on),
  drag: on => ipcRenderer.send('drag', on),
  menu: (list, mode) => ipcRenderer.send('menu', list, mode),
  character: () => ipcRenderer.invoke('character'),
  open: file => ipcRenderer.invoke('open-file', webUtils.getPathForFile(file)),
  pick: () => ipcRenderer.invoke('pick'),
  outside: () => ipcRenderer.invoke('outside'),
  allow: () => ipcRenderer.invoke('allow'),
  again: () => ipcRenderer.send('again'),
  look: () => ipcRenderer.invoke('look'),
  setLook: o => ipcRenderer.send('set-look', o),
  site: () => ipcRenderer.send('site'),
});
