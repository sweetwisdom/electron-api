import { BrowserWindow, app } from 'electron'

// 动态导入 node-window-manager，处理编译失败的情况
let windowManager = null
try {
  const wm = require('node-window-manager')
  windowManager = wm.windowManager
} catch (error) {
  console.error('Failed to load node-window-manager:', error.message)
  console.error('Please run: pnpm exec electron-builder install-app-deps')
  console.error('Or install Python 3.11 or earlier to compile native modules')
}

/**
 * 窗口管理器类
 * 负责监听外部窗口位置并更新工具条位置
 */
export class WindowManager {
  constructor() {
    this.toolbarWindow = null
    this.externalProcessId = null
    this.externalWindowHandle = null
    this.pollingInterval = null
    this.lastBounds = null
    this.pollInterval = 100 // 轮询间隔（毫秒）
    this.initialized = false
    this.moduleAvailable = !!windowManager
  }

  /**
   * 初始化窗口管理器（请求权限等）
   */
  async initialize() {
    if (this.initialized) {
      return
    }

    if (!this.moduleAvailable) {
      console.error('node-window-manager is not available. Native module compilation failed.')
      console.error('To fix this, run: pnpm exec electron-builder install-app-deps')
      this.initialized = true
      return
    }

    // macOS 需要请求辅助功能权限
    if (process.platform === 'darwin') {
      try {
        windowManager.requestAccessibility()
      } catch (error) {
        console.warn('Failed to request accessibility permission:', error)
      }
    }

    this.initialized = true
  }

  /**
   * 设置外部程序进程ID
   * @param {number} processId - 进程ID
   */
  setExternalProcessId(processId) {
    this.externalProcessId = processId
  }

  /**
   * 设置工具条窗口
   * @param {BrowserWindow} window - 工具条窗口
   */
  setToolbarWindow(window) {
    this.toolbarWindow = window
  }

  /**
   * 查找外部程序窗口
   * @returns {Object|null} 窗口对象或null
   */
  findExternalWindow() {
    if (!this.moduleAvailable) {
      return null
    }

    try {
      if (!this.initialized) {
        this.initialize()
      }

      const windows = windowManager.getWindows()
      
      // 优先通过进程ID匹配
      if (this.externalProcessId) {
        for (const win of windows) {
          try {
            if (win.processId === this.externalProcessId) {
              return win
            }
          } catch (error) {
            // 忽略单个窗口的错误，继续查找
            continue
          }
        }
      }

      // 如果进程ID匹配失败，尝试通过窗口标题匹配（记事本相关）
      for (const win of windows) {
        try {
          const title = win.getTitle()?.toLowerCase() || ''
          if (title.includes('notepad') || title.includes('记事本')) {
            return win
          }
        } catch (error) {
          // 忽略单个窗口的错误，继续查找
          continue
        }
      }

      return null
    } catch (error) {
      console.error('Error finding external window:', error)
      return null
    }
  }

  /**
   * 更新工具条位置
   */
  updateToolbarPosition() {
    if (!this.toolbarWindow || this.toolbarWindow.isDestroyed()) {
      return
    }

    const externalWindow = this.findExternalWindow()
    if (!externalWindow) {
      return
    }

    try {
      const bounds = externalWindow.getBounds()
      
      if (!bounds || typeof bounds.x !== 'number' || typeof bounds.y !== 'number') {
        return
      }

      // 检查位置是否真的变化了
      if (this.lastBounds && 
          this.lastBounds.x === bounds.x &&
          this.lastBounds.y === bounds.y &&
          this.lastBounds.width === bounds.width &&
          this.lastBounds.height === bounds.height) {
        return
      }

      this.lastBounds = { ...bounds }

      // 获取工具条窗口尺寸
      const toolbarBounds = this.toolbarWindow.getBounds()
      const toolbarWidth = toolbarBounds.width
      const toolbarHeight = toolbarBounds.height

      // 计算工具条位置：外部窗口右侧，垂直居中
      const x = bounds.x + bounds.width
      const y = bounds.y + Math.floor((bounds.height - toolbarHeight) / 2)

      // 确保位置有效
      if (isNaN(x) || isNaN(y)) {
        return
      }

      // 更新工具条位置
      this.toolbarWindow.setPosition(Math.round(x), Math.round(y), false)
    } catch (error) {
      console.error('Error updating toolbar position:', error)
    }
  }

  /**
   * 开始监听外部窗口位置
   */
  startPolling() {
    if (this.pollingInterval) {
      return
    }

    // 立即更新一次位置
    this.updateToolbarPosition()

    // 开始定时轮询
    this.pollingInterval = setInterval(() => {
      this.updateToolbarPosition()
    }, this.pollInterval)
  }

  /**
   * 停止监听
   */
  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval)
      this.pollingInterval = null
    }
    this.lastBounds = null
  }

  /**
   * 清理资源
   */
  cleanup() {
    this.stopPolling()
    this.toolbarWindow = null
    this.externalProcessId = null
    this.externalWindowHandle = null
  }
}

// 导出单例
export const windowManagerInstance = new WindowManager()
