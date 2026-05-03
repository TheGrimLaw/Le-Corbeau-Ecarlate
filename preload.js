const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  getConfig:       ()       => ipcRenderer.invoke('get-config'),
  minimize:        ()       => ipcRenderer.send('window-minimize'),
  maximize:        ()       => ipcRenderer.send('window-maximize'),
  close:           ()       => ipcRenderer.send('window-close'),
  checkJava:       ()       => ipcRenderer.invoke('check-java'),
  checkMinecraft:  ()       => ipcRenderer.invoke('check-minecraft'),
  checkMods:       ()       => ipcRenderer.invoke('check-mods'),
  syncMods:        ()       => ipcRenderer.invoke('sync-mods'),
  openModsFolder:  ()       => ipcRenderer.send('open-mods-folder'),
  launchGame:      (opts)   => ipcRenderer.invoke('launch-game', opts),
  loadProfile:     ()       => ipcRenderer.invoke('load-profile'),
  saveProfile:     (data)   => ipcRenderer.invoke('save-profile', data),
  openExternal:    (url)    => ipcRenderer.send('open-external', url),
  onSyncProgress:  (cb)     => ipcRenderer.on('sync-progress', (e, data) => cb(data)),
  offSyncProgress: ()       => ipcRenderer.removeAllListeners('sync-progress'),
});
