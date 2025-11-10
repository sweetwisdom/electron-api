import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  // 服务控制
  server: {
    start: (port) => ipcRenderer.invoke('server:start', port),
    stop: () => ipcRenderer.invoke('server:stop'),
    getStatus: () => ipcRenderer.invoke('server:status'),
    onStatusChange: (callback) => {
      ipcRenderer.on('server:status', (event, status) => callback(status))
      return () => ipcRenderer.removeAllListeners('server:status')
    }
  },

  // 文件操作
  file: {
    saveMarkdown: (content, defaultFilename) =>
      ipcRenderer.invoke('file:saveMarkdown', content, defaultFilename),
    exportBackup: (data) => ipcRenderer.invoke('file:exportBackup', data),
    importBackup: () => ipcRenderer.invoke('file:importBackup')
  },

  // 事件监听
  onApiReceived: (callback) => {
    ipcRenderer.on('api:received', (event, data) => callback(data))
    return () => ipcRenderer.removeAllListeners('api:received')
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}
