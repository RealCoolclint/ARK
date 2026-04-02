const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  spBoot:         ()                        => ipcRenderer.invoke('sp-boot'),
  spWriteSession: (profile, durationChoice) => ipcRenderer.invoke('sp-write-session', profile, durationChoice),
  spLoadSettings: (profileId)               => ipcRenderer.invoke('sp-load-settings', profileId),
  spSaveSettings: (profileId, settings)     => ipcRenderer.invoke('sp-save-settings', profileId, settings),
  pickFolder:          ()       => ipcRenderer.invoke('pick-folder'),
  analyseFolder:       (p)      => ipcRenderer.invoke('analyse-folder', p),
  mondayGetProjects:   (key)    => ipcRenderer.invoke('monday-get-projects', key),
  startArchive:        (opts)   => ipcRenderer.invoke('start-archive', opts),
  mondaySetArchive:    (data)   => ipcRenderer.invoke('monday-set-archive', data),
  onProgress:          (cb)     => ipcRenderer.on('archive-progress', (e, d) => cb(d)),
  getPathForFile: (file) => webUtils.getPathForFile(file)
});
