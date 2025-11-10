import express from 'express'
import { BrowserWindow } from 'electron'

let server = null
let app = null

/**
 * 启动 HTTP 服务
 * @param {number} port - 监听端口，默认 3737
 * @returns {Promise<void>}
 */
export function startServer(port = 3737) {
  return new Promise((resolve, reject) => {
    if (server) {
      resolve()
      return
    }

    app = express()

    // 解析 JSON 请求体
    app.use(express.json())

    // 设置 CORS，允许所有来源
    app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*')
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept')
      if (req.method === 'OPTIONS') {
        res.sendStatus(200)
      } else {
        next()
      }
    })

    // 接收 Postman 数据的接口
    app.post('/api/collect', (req, res) => {
      try {
        const data = req.body

        // 验证数据格式
        if (!data || !data.requestName || !data.request || !data.response) {
          res.status(400).json({ error: 'Invalid data format' })
          return
        }

        // 发送到所有渲染进程窗口
        const windows = BrowserWindow.getAllWindows()
        windows.forEach((window) => {
          if (window && !window.isDestroyed()) {
            window.webContents.send('api:received', data)
          }
        })

        // 返回成功响应
        res.json({ success: true, message: 'Data received' })
      } catch (error) {
        console.error('Error processing request:', error)
        res.status(500).json({ error: 'Internal server error' })
      }
    })

    // 健康检查接口
    app.get('/api/health', (req, res) => {
      res.json({ status: 'ok', port })
    })

    // 启动服务器
    server = app.listen(port, () => {
      console.log(`HTTP server started on port ${port}`)
      resolve()
    })

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use`)
        reject(new Error(`Port ${port} is already in use`))
      } else {
        console.error('Server error:', error)
        reject(error)
      }
    })
  })
}

/**
 * 停止 HTTP 服务
 * @returns {Promise<void>}
 */
export function stopServer() {
  return new Promise((resolve) => {
    if (server) {
      server.close(() => {
        server = null
        app = null
        console.log('HTTP server stopped')
        resolve()
      })
    } else {
      resolve()
    }
  })
}

/**
 * 获取服务状态
 * @returns {boolean}
 */
export function isServerRunning() {
  return server !== null && server.listening
}

/**
 * 获取服务端口
 * @returns {number|null}
 */
export function getServerPort() {
  return server ? server.address()?.port : null
}

