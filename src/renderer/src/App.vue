<template>
  <div class="app-layout">
    <!-- 顶部状态栏 -->
    <header class="app-header">
      <div class="header-content">
        <h2 class="app-title">接口文档工具</h2>
        <div class="header-actions">
          <a-space>
            <a-tag :color="serverStatus.running ? 'green' : 'red'">
              {{ serverStatus.running ? '● 运行中' : '○ 已停止' }}
            </a-tag>
            <span v-if="serverStatus.port" class="port-info">端口: {{ serverStatus.port }}</span>
            <a-button
              v-if="!serverStatus.running"
              type="primary"
              size="small"
              @click="handleStartServer"
            >
              启动服务
            </a-button>
            <a-button
              v-else
              type="outline"
              size="small"
              @click="handleStopServer"
            >
              停止服务
            </a-button>
            <StartApp />
          </a-space>
        </div>
      </div>
    </header>

    <!-- 主体内容区 -->
    <div class="app-body">
      <!-- 左侧项目列表 -->
      <aside class="app-sider">
        <ProjectList />
      </aside>

      <!-- 右侧主内容区 -->
      <main class="app-content">
        <ApiList />
      </main>
    </div>
  </div>

  <!-- 接口详情抽屉 -->
  <ApiDetail />
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { Message } from '@arco-design/web-vue'
import ProjectList from './views/ProjectList.vue'
import ApiList from './views/ApiList.vue'
import ApiDetail from './views/ApiDetail.vue'
import { useProjectStore } from './stores/project.js'
import { useApiStore } from './stores/api.js'
import { extractBaseUrl, extractPathname } from './utils/url.js'
import { jsonToTsType } from './services/typeGenerator.js'
import StartApp from './components/StartApp.vue'

const projectStore = useProjectStore()
const apiStore = useApiStore()

const serverStatus = ref({
  running: false,
  port: null
})

/**
 * 从路径中提取类型名称
 * @param {string} path - 请求路径
 * @param {string} fallbackName - 备用名称
 * @returns {string} 类型名称
 */
function extractTypeNameFromPath(path, fallbackName) {
  if (!path) return fallbackName

  // 提取路径最后的单词（去除斜杠和参数）
  const segments = path.split('/').filter((s) => s && !s.includes('?'))
  if (segments.length > 0) {
    const lastSegment = segments[segments.length - 1]
    // 移除路径参数（如 :id, {id} 等）
    const cleanSegment = lastSegment
      .replace(/[:{}]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')

    if (cleanSegment) {
      // 转换为 PascalCase
      return cleanSegment
        .split(/(?=[A-Z])|[-_]/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join('')
    }
  }

  // 如果路径提取失败，检查备用名称是否为中文
  if (/[\u4e00-\u9fa5]/.test(fallbackName)) {
    // 中文名称，尝试从路径提取
    return extractTypeNameFromPath(path, 'Api')
  }

  return fallbackName
}

let statusUnsubscribe = null
let apiReceivedUnsubscribe = null

// 获取服务状态
async function updateServerStatus() {
  try {
    if (!window.api?.server) {
      console.warn('window.api.server is not available')
      return
    }
    const status = await window.api.server.getStatus()
    serverStatus.value = status
  } catch (error) {
    console.error('Failed to get server status:', error)
  }
}

// 启动服务
async function handleStartServer() {
  try {
    if (!window.api?.server) {
      Message.error('服务接口不可用')
      return
    }
    const result = await window.api.server.start(3737)
    if (result.success) {
      Message.success('服务启动成功')
      await updateServerStatus()
    } else {
      Message.error(`服务启动失败: ${result.error}`)
    }
  } catch (error) {
    Message.error(`服务启动失败: ${error.message}`)
  }
}

// 停止服务
async function handleStopServer() {
  try {
    if (!window.api?.server) {
      Message.error('服务接口不可用')
      return
    }
    const result = await window.api.server.stop()
    if (result.success) {
      Message.success('服务已停止')
      await updateServerStatus()
    } else {
      Message.error(`服务停止失败: ${result.error}`)
    }
  } catch (error) {
    Message.error(`服务停止失败: ${error.message}`)
  }
}

// 处理接收到的接口数据
async function handleApiReceived(data) {
  try {
    // 提取基础信息
    const requestUrl = data.request?.url || ''
    const method = (data.request?.method || 'GET').toUpperCase()
    const requestName = data.requestName || '未命名接口'

    // 提取 baseUrl 和 path
    const baseUrl = extractBaseUrl(requestUrl)
    const path = extractPathname(requestUrl)

    if (!baseUrl || !path) {
      console.warn('Invalid API data:', data)
      return
    }

    // 优先使用当前选中的项目，如果没有则根据 baseUrl 查找或创建
    let projectId = null
    if (projectStore.currentProjectId) {
      const currentProject = projectStore.currentProject
      // 检查当前项目的 baseUrl 是否匹配
      if (currentProject && currentProject.baseUrl === baseUrl) {
        projectId = projectStore.currentProjectId
      } else {
        // baseUrl 不匹配，查找或创建新项目
        projectId = await projectStore.findOrCreateProject(baseUrl, baseUrl)
        // 自动切换到新项目
        projectStore.setCurrentProject(projectId)
      }
    } else {
      // 没有选中项目，查找或创建默认项目
      projectId = await projectStore.findOrCreateProject(baseUrl, baseUrl)
      // 自动选中该项目
      projectStore.setCurrentProject(projectId)
    }

    // 提取请求参数和响应数据
    const requestParams = data.request?.body || data.request?.headers || null
    const responseBody = data.response?.body || null

    // 从路径中提取类型名称（取路径最后的单词）
    const typeName = extractTypeNameFromPath(path, requestName)

    // 生成 TypeScript 类型定义
    const requestParamsType = requestParams
      ? jsonToTsType(requestParams, `${typeName}Request`)
      : ''
    const responseType = responseBody
      ? jsonToTsType(responseBody, `${typeName}Response`)
      : ''

    // 查找或创建接口
    await apiStore.findOrCreateApi(
      projectId,
      path,
      method,
      {
        name: requestName,
        requestParams,
        requestParamsType,
        responseBody,
        responseType
      }
    )

    // 刷新数据
    await projectStore.loadProjects()
    await apiStore.loadApis()

    // 如果当前选中的是该项目，刷新接口列表
    if (projectStore.currentProjectId === projectId) {
      await apiStore.loadApisByProject(projectId)
    }

    // 显示通知
    Message.success(`接口 "${requestName}" 已记录`)
  } catch (error) {
    console.error('Failed to process API data:', error)
    Message.error(`处理接口数据失败: ${error.message}`)
  }
}

onMounted(async () => {
  // 检查 window.api 是否可用
  if (!window.api) {
    console.error('window.api is not available')
    Message.error('应用初始化失败，请刷新页面')
    return
  }

  try {
    // 初始化服务状态
    await updateServerStatus()

    // 监听服务状态变化
    statusUnsubscribe = window.api.server.onStatusChange((status) => {
      serverStatus.value = status
    })

    // 监听接口数据接收
    apiReceivedUnsubscribe = window.api.onApiReceived(handleApiReceived)

    // 加载初始数据
    await projectStore.loadProjects()
    await apiStore.loadApis()
  } catch (error) {
    console.error('Failed to initialize app:', error)
    Message.error(`应用初始化失败: ${error.message}`)
  }
})

onUnmounted(() => {
  if (statusUnsubscribe) {
    statusUnsubscribe()
  }
  if (apiReceivedUnsubscribe) {
    apiReceivedUnsubscribe()
  }
})
</script>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

.app-header {
  flex-shrink: 0;
  background: var(--color-bg-2);
  border-bottom: 1px solid var(--color-border);
  padding: 0 20px;
  height: 60px;
  line-height: 60px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
}

.app-title {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
}

.header-actions {
  display: flex;
  align-items: center;
}

.port-info {
  color: var(--color-text-2);
  font-size: 12px;
}

.app-body {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
}

.app-sider {
  flex-shrink: 0;
  width: 280px;
  background: var(--color-bg-1);
  border-right: 1px solid var(--color-border);
  overflow-y: auto;
  overflow-x: hidden;
}

.app-content {
  flex: 1;
  min-width: 0;
  background: var(--color-bg-1);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
</style>
