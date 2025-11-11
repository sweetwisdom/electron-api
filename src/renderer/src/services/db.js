import { openDB } from 'idb'

const DB_NAME = 'api-doc-db'
const DB_VERSION = 1

/**
 * 初始化数据库
 * @returns {Promise<IDBPDatabase>}
 */
async function initDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // 创建 projects Object Store
      if (!db.objectStoreNames.contains('projects')) {
        const projectStore = db.createObjectStore('projects', {
          keyPath: 'id'
        })
        projectStore.createIndex('name', 'name', { unique: false })
        projectStore.createIndex('baseUrl', 'baseUrl', { unique: false })
      }

      // 创建 apis Object Store
      if (!db.objectStoreNames.contains('apis')) {
        const apiStore = db.createObjectStore('apis', {
          keyPath: 'id'
        })
        apiStore.createIndex('projectId', 'projectId', { unique: false })
        apiStore.createIndex('path', 'path', { unique: false })
        apiStore.createIndex('method', 'method', { unique: false })
        apiStore.createIndex('name', 'name', { unique: false })
        apiStore.createIndex('path_method', ['path', 'method'], { unique: false })
      }
    }
  })
}

/**
 * 生成 UUID
 * @returns {string}
 */
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// ==================== 项目相关操作 ====================

/**
 * 获取所有项目
 * @returns {Promise<Array>}
 */
export async function getAllProjects() {
  const db = await initDB()
  return db.getAll('projects')
}

/**
 * 根据 ID 获取项目
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export async function getProjectById(id) {
  const db = await initDB()
  return db.get('projects', id)
}

/**
 * 根据 baseUrl 查找项目
 * @param {string} baseUrl
 * @returns {Promise<Object|null>}
 */
export async function getProjectByBaseUrl(baseUrl) {
  const db = await initDB()
  const tx = db.transaction('projects', 'readonly')
  const store = tx.objectStore('projects')
  const index = store.index('baseUrl')
  const projects = await index.getAll(baseUrl)
  // 返回第一个匹配的项目（如果有多个，返回第一个）
  return projects.length > 0 ? projects[0] : null
}

/**
 * 创建项目
 * @param {Object} projectData
 * @returns {Promise<string>} 项目 ID
 */
export async function createProject(projectData) {
  const db = await initDB()
  const now = Date.now()
  const project = {
    id: generateId(),
    name: projectData.name,
    baseUrl: projectData.baseUrl,
    description: projectData.description || '',
    createdAt: now,
    updatedAt: now
  }
  await db.add('projects', project)
  return project.id
}

/**
 * 更新项目
 * @param {string} id
 * @param {Object} updates
 * @returns {Promise<void>}
 */
export async function updateProject(id, updates) {
  const db = await initDB()
  const project = await db.get('projects', id)
  if (!project) {
    throw new Error('Project not found')
  }
  const updated = {
    ...project,
    ...updates,
    updatedAt: Date.now()
  }
  await db.put('projects', updated)
}

/**
 * 删除项目
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteProject(id) {
  const db = await initDB()
  // 同时删除该项目下的所有接口
  const apis = await getApisByProjectId(id)
  const tx = db.transaction(['projects', 'apis'], 'readwrite')
  await tx.objectStore('projects').delete(id)
  for (const api of apis) {
    await tx.objectStore('apis').delete(api.id)
  }
  await tx.done
}

/**
 * 根据 baseUrl 自动匹配或创建项目
 * @param {string} baseUrl
 * @param {string} defaultName
 * @returns {Promise<string>} 项目 ID
 */
export async function findOrCreateProject(baseUrl, defaultName = '未命名项目') {
  let project = await getProjectByBaseUrl(baseUrl)
  if (!project) {
    const projectId = await createProject({
      name: defaultName,
      baseUrl
    })
    return projectId
  }
  return project.id
}

// ==================== 接口相关操作 ====================

/**
 * 获取所有接口
 * @returns {Promise<Array>}
 */
export async function getAllApis() {
  const db = await initDB()
  return db.getAll('apis')
}

/**
 * 根据项目 ID 获取接口列表
 * @param {string} projectId
 * @returns {Promise<Array>}
 */
export async function getApisByProjectId(projectId) {
  const db = await initDB()
  const index = db.transaction('apis', 'readonly').store.index('projectId')
  return index.getAll(projectId)
}

/**
 * 根据 ID 获取接口
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export async function getApiById(id) {
  const db = await initDB()
  return db.get('apis', id)
}

/**
 * 根据 path 和 method 查找接口
 * @param {string} projectId
 * @param {string} path
 * @param {string} method
 * @returns {Promise<Object|null>}
 */
export async function getApiByPathAndMethod(projectId, path, method) {
  const db = await initDB()
  const tx = db.transaction('apis', 'readonly')
  const store = tx.objectStore('apis')
  const index = store.index('projectId')
  const apis = await index.getAll(projectId)
  return apis.find((api) => api.path === path && api.method === method) || null
}

/**
 * 创建接口记录
 * @param {Object} apiData
 * @returns {Promise<string>} 接口 ID
 */
export async function createApi(apiData) {
  const db = await initDB()
  const now = Date.now()
  const api = {
    id: generateId(),
    projectId: apiData.projectId,
    name: apiData.name,
    path: apiData.path,
    method: apiData.method,
    requestParams: apiData.requestParams || null,
    requestParamsType: apiData.requestParamsType || '',
    responseBody: apiData.responseBody || null,
    responseType: apiData.responseType || '',
    tags: apiData.tags || [],
    description: apiData.description || '',
    createdAt: apiData.createdAt || now,
    updatedAt: apiData.updatedAt || now,
    callCount: apiData.callCount !== undefined ? apiData.callCount : 1
  }
  await db.add('apis', api)
  return api.id
}

/**
 * 更新接口记录
 * @param {string} id
 * @param {Object} updates
 * @returns {Promise<void>}
 */
export async function updateApi(id, updates) {
  const db = await initDB()
  const api = await db.get('apis', id)
  if (!api) {
    throw new Error('API not found')
  }
  const updated = {
    ...api,
    ...updates,
    updatedAt: Date.now()
  }
  await db.put('apis', updated)
}

/**
 * 增加接口调用次数
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function incrementApiCallCount(id) {
  const db = await initDB()
  const api = await db.get('apis', id)
  if (!api) {
    throw new Error('API not found')
  }
  await updateApi(id, {
    callCount: (api.callCount || 0) + 1
  })
}

/**
 * 删除接口
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteApi(id) {
  const db = await initDB()
  await db.delete('apis', id)
}

/**
 * 批量删除接口
 * @param {Array<string>} ids
 * @returns {Promise<void>}
 */
export async function deleteApis(ids) {
  const db = await initDB()
  const tx = db.transaction('apis', 'readwrite')
  for (const id of ids) {
    await tx.store.delete(id)
  }
  await tx.done
}

/**
 * 搜索接口
 * @param {Object} filters
 * @returns {Promise<Array>}
 */
export async function searchApis(filters = {}) {
  const db = await initDB()
  let apis = await db.getAll('apis')

  // 按项目 ID 筛选
  if (filters.projectId) {
    apis = apis.filter((api) => api.projectId === filters.projectId)
  }

  // 按请求方式筛选
  if (filters.method) {
    apis = apis.filter((api) => api.method === filters.method)
  }

  // 按标签筛选
  if (filters.tags && filters.tags.length > 0) {
    apis = apis.filter((api) => {
      if (!api.tags || api.tags.length === 0) return false
      return filters.tags.some((tag) => api.tags.includes(tag))
    })
  }

  // 按名称搜索
  if (filters.name) {
    const nameLower = filters.name.toLowerCase()
    apis = apis.filter((api) => api.name.toLowerCase().includes(nameLower))
  }

  return apis
}

