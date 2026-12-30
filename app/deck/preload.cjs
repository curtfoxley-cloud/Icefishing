const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('icebound', { quit: () => ipcRenderer.send('quit') });
