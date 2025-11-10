import { defineStore } from 'pinia'
import {
  getAllApis,
  getApisByProjectId,
  getApiById,
  createApi,
  updateApi,
  deleteApi,
  deleteApis,
  searchApis,
  incrementApiCallCount,
  getApiByPathAndMethod
} from '../services/db.js'

export const useApiStore = defineStore('api', {
  state: () => ({
    apis: [],
    currentApiId: null,
    loading: false,
    filters: {
      projectId: null,
      method: null,
      tags: [],
      name: ''
    }
  }),

  getters: {
    currentApi: (state) => {
      if (!state.currentApiId) return null
      return state.apis.find((a) => a.id === state.currentApiId)
    },

    filteredApis: (state) => {
      let result = state.apis

      if (state.filters.projectId) {
        result = result.filter((api) => api.projectId === state.filters.projectId)
      }

      if (state.filters.method) {
        result = result.filter((api) => api.method === state.filters.method)
      }

      if (state.filters.tags && state.filters.tags.length > 0) {
        result = result.filter((api) => {
          if (!api.tags || api.tags.length === 0) return false
          return state.filters.tags.some((tag) => api.tags.includes(tag))
        })
      }

      if (state.filters.name) {
        const nameLower = state.filters.name.toLowerCase()
        result = result.filter((api) => api.name.toLowerCase().includes(nameLower))
      }

      return result
    },

    apiCount: (state) => state.apis.length
  },

  actions: {
    /**
     * 加载所有接口
     */
    async loadApis() {
      this.loading = true
      try {
        this.apis = await getAllApis()
      } catch (error) {
        console.error('Failed to load apis:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    /**
     * 根据项目 ID 加载接口
     * @param {string} projectId
     */
    async loadApisByProject(projectId) {
      this.loading = true
      try {
        this.apis = await getApisByProjectId(projectId)
      } catch (error) {
        console.error('Failed to load apis by project:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    /**
     * 设置当前选中的接口
     * @param {string} apiId
     */
    setCurrentApi(apiId) {
      this.currentApiId = apiId
    },

    /**
     * 设置筛选条件
     * @param {Object} filters
     */
    setFilters(filters) {
      this.filters = { ...this.filters, ...filters }
    },

    /**
     * 重置筛选条件
     */
    resetFilters() {
      this.filters = {
        projectId: null,
        method: null,
        tags: [],
        name: ''
      }
    },

    /**
     * 创建接口
     * @param {Object} apiData
     */
    async createApi(apiData) {
      try {
        const id = await createApi(apiData)
        await this.loadApis()
        return id
      } catch (error) {
        console.error('Failed to create api:', error)
        throw error
      }
    },

    /**
     * 更新接口
     * @param {string} id
     * @param {Object} updates
     */
    async updateApi(id, updates) {
      try {
        await updateApi(id, updates)
        await this.loadApis()
        // 如果更新的是当前接口，更新状态
        if (id === this.currentApiId) {
          const api = await getApiById(id)
          const index = this.apis.findIndex((a) => a.id === id)
          if (index !== -1) {
            this.apis[index] = api
          }
        }
      } catch (error) {
        console.error('Failed to update api:', error)
        throw error
      }
    },

    /**
     * 删除接口
     * @param {string} id
     */
    async deleteApi(id) {
      try {
        await deleteApi(id)
        // 如果删除的是当前接口，清空选中
        if (id === this.currentApiId) {
          this.currentApiId = null
        }
        await this.loadApis()
      } catch (error) {
        console.error('Failed to delete api:', error)
        throw error
      }
    },

    /**
     * 批量删除接口
     * @param {Array<string>} ids
     */
    async deleteApis(ids) {
      try {
        await deleteApis(ids)
        // 如果删除的包含当前接口，清空选中
        if (ids.includes(this.currentApiId)) {
          this.currentApiId = null
        }
        await this.loadApis()
      } catch (error) {
        console.error('Failed to delete apis:', error)
        throw error
      }
    },

    /**
     * 增加接口调用次数
     * @param {string} id
     */
    async incrementCallCount(id) {
      try {
        await incrementApiCallCount(id)
        await this.loadApis()
      } catch (error) {
        console.error('Failed to increment call count:', error)
        throw error
      }
    },

    /**
     * 根据 path 和 method 查找或创建接口
     * @param {string} projectId
     * @param {string} path
     * @param {string} method
     * @param {Object} apiData
     */
    async findOrCreateApi(projectId, path, method, apiData) {
      try {
        let api = await getApiByPathAndMethod(projectId, path, method)
        if (api) {
          // 更新现有接口
          await this.updateApi(api.id, {
            ...apiData,
            callCount: (api.callCount || 0) + 1
          })
          await this.incrementCallCount(api.id)
          return api.id
        } else {
          // 创建新接口
          return await this.createApi({
            projectId,
            path,
            method,
            ...apiData
          })
        }
      } catch (error) {
        console.error('Failed to find or create api:', error)
        throw error
      }
    }
  }
})

