import { defineStore } from 'pinia'
import {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  findOrCreateProject
} from '../services/db.js'

export const useProjectStore = defineStore('project', {
  state: () => ({
    projects: [],
    currentProjectId: null,
    loading: false
  }),

  getters: {
    currentProject: (state) => {
      if (!state.currentProjectId) return null
      return state.projects.find((p) => p.id === state.currentProjectId)
    },

    projectCount: (state) => state.projects.length
  },

  actions: {
    /**
     * 加载所有项目
     */
    async loadProjects() {
      this.loading = true
      try {
        this.projects = await getAllProjects()
      } catch (error) {
        console.error('Failed to load projects:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    /**
     * 设置当前选中的项目
     * @param {string} projectId
     */
    setCurrentProject(projectId) {
      this.currentProjectId = projectId
    },

    /**
     * 创建项目
     * @param {Object} projectData
     */
    async createProject(projectData) {
      try {
        const id = await createProject(projectData)
        await this.loadProjects()
        return id
      } catch (error) {
        console.error('Failed to create project:', error)
        throw error
      }
    },

    /**
     * 更新项目
     * @param {string} id
     * @param {Object} updates
     */
    async updateProject(id, updates) {
      try {
        await updateProject(id, updates)
        await this.loadProjects()
        // 如果更新的是当前项目，更新状态
        if (id === this.currentProjectId) {
          const project = await getProjectById(id)
          const index = this.projects.findIndex((p) => p.id === id)
          if (index !== -1) {
            this.projects[index] = project
          }
        }
      } catch (error) {
        console.error('Failed to update project:', error)
        throw error
      }
    },

    /**
     * 删除项目
     * @param {string} id
     */
    async deleteProject(id) {
      try {
        await deleteProject(id)
        // 如果删除的是当前项目，清空选中
        if (id === this.currentProjectId) {
          this.currentProjectId = null
        }
        await this.loadProjects()
      } catch (error) {
        console.error('Failed to delete project:', error)
        throw error
      }
    },

    /**
     * 根据 baseUrl 查找或创建项目
     * @param {string} baseUrl
     * @param {string} defaultName
     */
    async findOrCreateProject(baseUrl, defaultName) {
      try {
        const projectId = await findOrCreateProject(baseUrl, defaultName)
        await this.loadProjects()
        return projectId
      } catch (error) {
        console.error('Failed to find or create project:', error)
        throw error
      }
    }
  }
})

