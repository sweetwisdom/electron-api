import { ipcMain, dialog, BrowserWindow } from 'electron'
import { writeFile, readFile } from 'fs/promises'
import { join } from 'path'
import { spawn } from 'child_process'
import { is } from '@electron-toolkit/utils'
import { startServer, stopServer, isServerRunning, getServerPort } from './server.js'
import { windowManagerInstance } from './window-manager.js'

let mainWindow = null
let toolbarWindow = null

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

  // 启动外部程序
  ipcMain.handle('app:start', async (event, appPath) => {
    try {
      const process = spawn(appPath, [], {
        detached: true,
        stdio: 'ignore'
      })

      process.unref()

      // 等待一小段时间让程序启动
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // 设置进程ID到窗口管理器
      windowManagerInstance.setExternalProcessId(process.pid)

      return {
        success: true,
        processId: process.pid
      }
    } catch (error) {
      console.error('Failed to start app:', error)
      return { success: false, error: error.message }
    }
  })

  // 获取外部窗口位置
  ipcMain.handle('app:getWindowBounds', async () => {
    try {
      const externalWindow = windowManagerInstance.findExternalWindow()
      if (!externalWindow) {
        return { success: false, error: 'External window not found' }
      }

      const bounds = externalWindow.getBounds()
      return {
        success: true,
        bounds: {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height
        }
      }
    } catch (error) {
      console.error('Failed to get window bounds:', error)
      return { success: false, error: error.message }
    }
  })

  // 创建工具条窗口
  ipcMain.handle('app:createToolbar', async (event) => {
    try {
      // 检查窗口管理器是否可用
      if (!windowManagerInstance.moduleAvailable) {
        return {
          success: false,
          error: '窗口管理模块不可用。请运行: pnpm exec electron-builder install-app-deps 来编译原生模块。'
        }
      }

      // 如果工具条窗口已存在，先关闭
      if (toolbarWindow && !toolbarWindow.isDestroyed()) {
        toolbarWindow.close()
      }

      // 创建工具条窗口
      toolbarWindow = new BrowserWindow({
        width: 60,
        height: 200,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        webPreferences: {
          preload: join(__dirname, '../preload/index.js'),
          nodeIntegration: false,
          contextIsolation: true
        }
      })

      // 设置窗口管理器引用
      windowManagerInstance.setToolbarWindow(toolbarWindow)

      // 加载工具条页面
      if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
        await toolbarWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/toolbar.html`)
      } else {
        await toolbarWindow.loadFile(join(__dirname, '../renderer/toolbar.html'))
      }

      // 开始监听外部窗口位置
      windowManagerInstance.startPolling()

      // 窗口关闭时清理
      toolbarWindow.on('closed', () => {
        windowManagerInstance.stopPolling()
        toolbarWindow = null
      })

      return { success: true }
    } catch (error) {
      console.error('Failed to create toolbar:', error)
      return { success: false, error: error.message }
    }
  })

  // 更新工具条位置
  ipcMain.handle('app:updateToolbarPosition', async () => {
    try {
      windowManagerInstance.updateToolbarPosition()
      return { success: true }
    } catch (error) {
      console.error('Failed to update toolbar position:', error)
      return { success: false, error: error.message }
    }
  })

  // 关闭工具条窗口
  ipcMain.handle('app:closeToolbar', async () => {
    try {
      if (toolbarWindow && !toolbarWindow.isDestroyed()) {
        toolbarWindow.close()
        toolbarWindow = null
      }
      windowManagerInstance.stopPolling()
      return { success: true }
    } catch (error) {
      console.error('Failed to close toolbar:', error)
      return { success: false, error: error.message }
    }
  })
}

