import { app, shell, BrowserWindow, ipcMain, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { startServer, stopServer, isServerRunning } from './server.js'
import { registerIpcHandlers, setMainWindow } from './ipc-handlers.js'

let mainWindow = null
let tray = null

// 标记应用是否正在退出
app.isQuiting = false

// 确保只有一个实例运行
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  // 如果已经有实例运行，退出
  app.quit()
} else {
  // 处理第二个实例启动的情况
  app.on('second-instance', () => {
    // 如果主窗口存在，显示并聚焦
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    } else {
      // 如果窗口不存在，重新创建
      createWindow()
    }
  })
}

function createWindow() {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  // 设置主窗口引用
  setMainWindow(mainWindow)

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // Windows 下关闭窗口时隐藏而不是销毁，以便通过托盘重新打开
  mainWindow.on('close', (event) => {
    if (process.platform !== 'darwin') {
      // Windows 和 Linux：隐藏窗口而不是关闭
      if (!app.isQuiting) {
        event.preventDefault()
        mainWindow.hide()
      }
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function createTray() {
  // 创建系统托盘图标
  const trayIcon = nativeImage.createFromPath(icon)
  tray = new Tray(trayIcon)

  // 更新托盘菜单
  updateTrayMenu()

  // 点击托盘图标显示/隐藏窗口
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide()
      } else {
        // 如果窗口不存在或被销毁，重新创建
        if (mainWindow.isDestroyed()) {
          createWindow()
        } else {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    } else {
      // 如果窗口为 null，重新创建
      createWindow()
    }
  })
}

function updateTrayMenu() {
  if (!tray) return

  const serverStatus = isServerRunning()
  const contextMenu = Menu.buildFromTemplate([
    {
      label: `服务状态: ${serverStatus ? '● 运行中' : '○ 已停止'}`,
      enabled: false
    },
    { type: 'separator' },
    {
      label: '显示窗口',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          if (mainWindow.isMinimized()) mainWindow.restore()
          mainWindow.show()
          mainWindow.focus()
        } else {
          // 如果窗口不存在或被销毁，重新创建
          createWindow()
        }
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: async () => {
        // 标记应用正在退出
        app.isQuiting = true
        // 停止 HTTP 服务
        await stopServer()
        // 退出应用
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)
  tray.setToolTip(`接口文档工具 - ${serverStatus ? '运行中' : '已停止'}`)
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // 注册 IPC 处理器
  registerIpcHandlers()

  // 创建系统托盘
  createTray()

  // 创建主窗口
  createWindow()

  // 应用启动时自动启动 HTTP 服务
  try {
    await startServer(3737)
    updateTrayMenu()
    console.log('HTTP server started automatically on port 3737')
  } catch (error) {
    console.error('Failed to start HTTP server:', error)
  }

  // 监听服务状态变化，更新托盘菜单
  setInterval(() => {
    updateTrayMenu()
  }, 2000)

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  // 在 Windows 和 Linux 上，关闭窗口时不退出应用（因为有系统托盘）
  // 在 macOS 上，保持默认行为
  if (process.platform === 'darwin') {
    app.quit()
  }
})

// 应用退出前停止 HTTP 服务
app.on('before-quit', async (event) => {
  // 如果服务正在运行，停止它
  if (isServerRunning()) {
    event.preventDefault() // 阻止立即退出
    try {
      await stopServer()
      console.log('HTTP server stopped before quit')
    } catch (error) {
      console.error('Error stopping server before quit:', error)
    }
    // 停止服务后，允许退出
    app.quit()
  }
})

// 应用退出时清理资源
app.on('will-quit', async (event) => {
  // 确保服务已停止
  if (isServerRunning()) {
    event.preventDefault()
    try {
      await stopServer()
      console.log('HTTP server stopped on will-quit')
    } catch (error) {
      console.error('Error stopping server on will-quit:', error)
    }
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
