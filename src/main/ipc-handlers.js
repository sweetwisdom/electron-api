import { ipcMain, dialog, BrowserWindow } from 'electron'
import { writeFile, readFile } from 'fs/promises'
import { join } from 'path'
import { startServer, stopServer, isServerRunning, getServerPort } from './server.js'

let mainWindow = null

/**
 * 设置主窗口引用
 * @param {BrowserWindow} window
 */
export function setMainWindow(window) {
  mainWindow = window
}

/**
 * 发送服务状态到渲染进程
 */
function sendServerStatus() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('server:status', {
      running: isServerRunning(),
      port: getServerPort()
    })
  }
}

/**
 * 注册所有 IPC 处理器
 */
export function registerIpcHandlers() {
  // 启动 HTTP 服务
  ipcMain.handle('server:start', async (event, port = 3737) => {
    try {
      await startServer(port)
      sendServerStatus()
      return { success: true, port: getServerPort() }
    } catch (error) {
      console.error('Failed to start server:', error)
      return { success: false, error: error.message }
    }
  })

  // 停止 HTTP 服务
  ipcMain.handle('server:stop', async () => {
    try {
      await stopServer()
      sendServerStatus()
      return { success: true }
    } catch (error) {
      console.error('Failed to stop server:', error)
      return { success: false, error: error.message }
    }
  })

  // 获取服务状态
  ipcMain.handle('server:status', async () => {
    return {
      running: isServerRunning(),
      port: getServerPort()
    }
  })

  // 保存 Markdown 文件
  ipcMain.handle('file:saveMarkdown', async (event, content, defaultFilename) => {
    try {
      const window = BrowserWindow.fromWebContents(event.sender)
      if (!window) {
        return { success: false, error: 'Window not found' }
      }

      const result = await dialog.showSaveDialog(window, {
        title: '保存 Markdown 文档',
        defaultPath: defaultFilename || '接口文档.md',
        filters: [
          { name: 'Markdown', extensions: ['md'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      })

      if (result.canceled) {
        return { success: false, canceled: true }
      }

      await writeFile(result.filePath, content, 'utf-8')
      return { success: true, path: result.filePath }
    } catch (error) {
      console.error('Failed to save markdown:', error)
      return { success: false, error: error.message }
    }
  })

  // 导出数据备份
  ipcMain.handle('file:exportBackup', async (event, data) => {
    try {
      const window = BrowserWindow.fromWebContents(event.sender)
      if (!window) {
        return { success: false, error: 'Window not found' }
      }

      const result = await dialog.showSaveDialog(window, {
        title: '导出数据备份',
        defaultPath: `api-doc-backup-${Date.now()}.json`,
        filters: [
          { name: 'JSON', extensions: ['json'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      })

      if (result.canceled) {
        return { success: false, canceled: true }
      }

      const content = JSON.stringify(data, null, 2)
      await writeFile(result.filePath, content, 'utf-8')
      return { success: true, path: result.filePath }
    } catch (error) {
      console.error('Failed to export backup:', error)
      return { success: false, error: error.message }
    }
  })

  // 导入数据备份
  ipcMain.handle('file:importBackup', async (event) => {
    try {
      const window = BrowserWindow.fromWebContents(event.sender)
      if (!window) {
        return { success: false, error: 'Window not found' }
      }

      const result = await dialog.showOpenDialog(window, {
        title: '导入数据备份',
        filters: [
          { name: 'JSON', extensions: ['json'] },
          { name: 'All Files', extensions: ['*'] }
        ],
        properties: ['openFile']
      })

      if (result.canceled) {
        return { success: false, canceled: true }
      }

      const filePath = result.filePaths[0]
      const content = await readFile(filePath, 'utf-8')
      const data = JSON.parse(content)
      return { success: true, data }
    } catch (error) {
      console.error('Failed to import backup:', error)
      return { success: false, error: error.message }
    }
  })
}

