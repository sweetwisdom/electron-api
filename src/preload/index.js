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
  },

  // 应用启动和工具条
  app: {
    start: (appPath) => ipcRenderer.invoke('app:start', appPath),
    getWindowBounds: () => ipcRenderer.invoke('app:getWindowBounds'),
    createToolbar: () => ipcRenderer.invoke('app:createToolbar'),
    updateToolbarPosition: () => ipcRenderer.invoke('app:updateToolbarPosition'),
    closeToolbar: () => ipcRenderer.invoke('app:closeToolbar'),
    onWindowPositionChange: (callback) => {
      // 通过定时器模拟位置变化事件
      const interval = setInterval(() => {
        ipcRenderer.invoke('app:getWindowBounds').then((result) => {
          if (result.success) {
            callback(result.bounds)
          }
        })
      }, 100)
      return () => clearInterval(interval)
    }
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
