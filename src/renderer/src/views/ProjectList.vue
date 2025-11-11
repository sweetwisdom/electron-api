<template>
  <div class="project-list">
    <div class="project-list-header">
      <div class="header-title">
        <h3 class="title-text">项目列表</h3>
        <span class="title-count" v-if="projectStore.projects.length > 0">
          ({{ projectStore.projects.length }})
        </span>
        <div style="flex:1;text-align: right;">
           <a-dropdown @select="handleMenuAction">
          <a-button size="small" class="menu-btn">
            <template #icon>
              <IconMore />
            </template>
          </a-button>
          <template #content>
            <a-doption value="refresh">
              <template #icon>
                <IconRefresh />
              </template>
              刷新数据
            </a-doption>
            <a-doption value="export">
              <template #icon>
                <IconDownload />
              </template>
              导出数据
            </a-doption>
            <a-doption value="import">
              <template #icon>
                <IconUpload />
              </template>
              导入数据
            </a-doption>
          </template>
        </a-dropdown>
        </div>
      </div>
      <div class="header-actions">
        <a-input-search
          size="small"
          v-model="searchText"
          placeholder="搜索项目"
          allow-clear
          class="search-input"
          @search="handleSearch"
        />

        <a-button size="small" type="primary" class="create-btn" @click="handleCreateProject">
          <template #icon>
            <IconPlus />
          </template>
          新建
        </a-button>
      </div>
    </div>

    <div class="project-list-content">
      <a-spin :loading="projectStore.loading" style="width: 100%;">
        <a-list :data="filteredProjects">
          <template #item="{ item }">
            <a-list-item
              :class="{ 'project-item-active': item.id === projectStore.currentProjectId }"
              class="project-item"
              @click="handleSelectProject(item.id)"
            >
              <a-list-item-meta>
                <template #title>
                  <div class="project-title">
                    <span>{{ item.name }}</span>
                    <a-dropdown @select="handleProjectAction($event, item)">
                      <a-button type="text" size="mini" @click.stop>
                        <template #icon>
                          <IconMore />
                        </template>
                      </a-button>
                      <template #content>
                        <a-doption value="edit">编辑</a-doption>
                        <a-doption value="delete">删除</a-doption>
                      </template>
                    </a-dropdown>
                  </div>
                </template>
                <template #description>
                  <div class="project-info">
                    <div class="project-base-url">{{ item.baseUrl }}</div>
                    <div class="project-meta">
                      <span>接口数: {{ getApiCount(item.id) }}</span>
                      <span>更新: {{ formatTime(item.updatedAt, 'relative') }}</span>
                    </div>
                  </div>
                </template>
              </a-list-item-meta>
            </a-list-item>
          </template>
        </a-list>
      </a-spin>
    </div>
  </div>

  <!-- 项目编辑对话框 -->
  <a-modal
    v-model:visible="projectModalVisible"
    :title="editingProject ? '编辑项目' : '新建项目'"
    @ok="handleSaveProject"
    @cancel="handleCancelProject"
  >
    <a-form :model="projectForm">
      <a-form-item label="项目名称" field="name">
        <a-input v-model="projectForm.name" placeholder="请输入项目名称" />
      </a-form-item>
      <a-form-item label="Base URL" field="baseUrl">
        <a-input v-model="projectForm.baseUrl" placeholder="例如: https://api.example.com" />
      </a-form-item>
      <a-form-item label="描述" field="description">
        <a-textarea
          v-model="projectForm.description"
          placeholder="请输入项目描述"
          :auto-size="{ minRows: 2, maxRows: 4 }"
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Message, Modal } from '@arco-design/web-vue'
import {
  IconPlus,
  IconMore,
  IconRefresh,
  IconDownload,
  IconUpload
} from '@arco-design/web-vue/es/icon'
import { useProjectStore } from '../stores/project.js'
import { useApiStore } from '../stores/api.js'
import { formatTime } from '../utils/time.js'
import { getAllProjects, getAllApis } from '../services/db.js'

const projectStore = useProjectStore()
const apiStore = useApiStore()

const searchText = ref('')
const projectModalVisible = ref(false)
const editingProject = ref(null)
const projectForm = ref({
  name: '',
  baseUrl: '',
  description: ''
})

const filteredProjects = computed(() => {
  if (!searchText.value) {
    return projectStore.projects
  }
  const text = searchText.value.toLowerCase()
  return projectStore.projects.filter(
    (p) => p.name.toLowerCase().includes(text) || p.baseUrl.toLowerCase().includes(text)
  )
})

function getApiCount(projectId) {
  return apiStore.apis.filter((api) => api.projectId === projectId).length
}

function handleSearch() {
  // 搜索逻辑已在 computed 中实现
}

function handleSelectProject(projectId) {
  projectStore.setCurrentProject(projectId)
  apiStore.loadApisByProject(projectId)
}

function handleCreateProject() {
  editingProject.value = null
  projectForm.value = {
    name: '',
    baseUrl: '',
    description: ''
  }
  projectModalVisible.value = true
}

function handleProjectAction(action, project) {
  if (action === 'edit') {
    editingProject.value = project
    projectForm.value = {
      name: project.name,
      baseUrl: project.baseUrl,
      description: project.description || ''
    }
    projectModalVisible.value = true
  } else if (action === 'delete') {
    handleDeleteProject(project.id)
  }
}

async function handleSaveProject() {
  if (!projectForm.value.name || !projectForm.value.baseUrl) {
    Message.warning('请填写项目名称和 Base URL')
    return
  }

  try {
    if (editingProject.value) {
      await projectStore.updateProject(editingProject.value.id, projectForm.value)
      Message.success('项目更新成功')
    } else {
      await projectStore.createProject(projectForm.value)
      Message.success('项目创建成功')
    }
    projectModalVisible.value = false
  } catch (error) {
    Message.error(`操作失败: ${error.message}`)
  }
}

function handleCancelProject() {
  projectModalVisible.value = false
  editingProject.value = null
}

async function handleDeleteProject(projectId) {
  try {
    await projectStore.deleteProject(projectId)
    Message.success('项目删除成功')
  } catch (error) {
    Message.error(`删除失败: ${error.message}`)
  }
}

// 处理菜单操作
async function handleMenuAction(action) {
  if (action === 'refresh') {
    await handleRefresh()
  } else if (action === 'export') {
    await handleExportData()
  } else if (action === 'import') {
    await handleImportData()
  }
}

// 刷新数据
async function handleRefresh() {
  try {
    await projectStore.loadProjects()
    await apiStore.loadApis()
    Message.success('数据刷新成功')
  } catch (error) {
    Message.error(`刷新失败: ${error.message}`)
  }
}

// 导出数据
async function handleExportData() {
  try {
    // 获取所有项目和接口数据
    const projects = await getAllProjects()
    const apis = await getAllApis()

    const exportData = {
      version: '1.0',
      exportTime: new Date().toISOString(),
      projects,
      apis
    }

    const result = await window.api.file.exportBackup(exportData)

    if (result.success) {
      Message.success(`数据导出成功: ${result.path}`)
    } else if (!result.canceled) {
      Message.error(`导出失败: ${result.error}`)
    }
  } catch (error) {
    Message.error(`导出失败: ${error.message}`)
  }
}

// 导入数据
async function handleImportData() {
  try {
    Modal.confirm({
      title: '导入数据',
      content: '导入数据将覆盖现有数据，是否继续？',
      onOk: async () => {
        try {
          const result = await window.api.file.importBackup()

          if (result.canceled) {
            return
          }

          if (!result.success) {
            Message.error(`导入失败: ${result.error}`)
            return
          }

          const { data } = result

          // 验证数据格式
          if (!data || !data.projects || !data.apis) {
            Message.error('数据格式不正确')
            return
          }

          // 清空现有数据
          const allProjects = await getAllProjects()

          // 删除所有现有项目（会同时删除关联的接口）
          for (const project of allProjects) {
            await projectStore.deleteProject(project.id)
          }

          // 导入新数据 - 创建项目并建立ID映射
          const projectIdMap = new Map()
          for (const project of data.projects) {
            const newProjectId = await projectStore.createProject({
              name: project.name,
              baseUrl: project.baseUrl,
              description: project.description
            })
            // 建立旧ID到新ID的映射
            projectIdMap.set(project.id, newProjectId)
          }

          // 重新加载项目
          await projectStore.loadProjects()

          // 导入接口数据
          for (const api of data.apis) {
            const newProjectId = projectIdMap.get(api.projectId)
            if (newProjectId) {
              // 直接调用 db.createApi 以保留所有原始数据（包括 callCount、createdAt 等）
              const { createApi: dbCreateApi } = await import('../services/db.js')
              await dbCreateApi({
                projectId: newProjectId,
                name: api.name,
                path: api.path,
                method: api.method,
                requestParams: api.requestParams,
                requestParamsType: api.requestParamsType,
                responseBody: api.responseBody,
                responseType: api.responseType,
                tags: api.tags || [],
                description: api.description || '',
                callCount: api.callCount,
                createdAt: api.createdAt,
                updatedAt: api.updatedAt
              })
            }
          }

          // 刷新数据
          await projectStore.loadProjects()
          await apiStore.loadApis()

          Message.success('数据导入成功')
        } catch (error) {
          console.error('Import error:', error)
          Message.error(`导入失败: ${error.message}`)
        }
      }
    })
  } catch (error) {
    Message.error(`导入失败: ${error.message}`)
  }
}

onMounted(async () => {
  await projectStore.loadProjects()
  await apiStore.loadApis()
})
</script>

<style scoped>
.project-list {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.project-list-header {
  flex-shrink: 0;
  padding: 20px;
  border-bottom: 1px solid var(--color-border);
  background: linear-gradient(to bottom, var(--color-bg-2), var(--color-bg-1));
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
}

.header-title {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
  gap: 8px;
}

.title-text {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-1);
}

.title-count {
  font-size: 14px;
  color: var(--color-text-3);
  font-weight: normal;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.search-input {
  flex: 1;
  min-width: 0;
}

.search-input :deep(.arco-input) {
  border-radius: 6px;
  transition: all 0.2s;
}

.search-input :deep(.arco-input:focus-within) {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px var(--color-primary-light-1);
}

.menu-btn {
  flex-shrink: 0;
  border-radius: 6px;
  transition: all 0.2s;
}

.create-btn {
  flex-shrink: 0;
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(22, 93, 255, 0.15);
}

.create-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(22, 93, 255, 0.2);
}

.create-btn:active {
  transform: translateY(0);
}

.project-list-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  width: 100%;
}

.project-item {
  width: 100%;
  cursor: pointer;
  transition: all 0.2s;
  border-radius: 4px;
  margin-bottom: 4px;
  padding: 8px 12px;
}

.project-item:hover {
  background: var(--color-fill-2);
}

.project-item-active {
  background: var(--color-primary-light-1);
  border-left: 3px solid var(--color-primary);
}

.project-item-active:hover {
  background: var(--color-primary-light-1);
}

.project-item-active .project-title span {
  color: var(--color-primary);
  font-weight: 500;
}

.project-title {
  display: flex;
  min-width: 0;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.project-title span {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-1);
  transition: color 0.2s;
}

.project-info {
  font-size: 12px;
  color: var(--color-text-2);
}

.project-base-url {
  margin-bottom: 6px;
  word-break: break-all;
  font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
  font-size: 11px;
  color: var(--color-text-3);
  background: var(--color-fill-1);
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-block;
  max-width: 100%;
}

.project-meta {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-top: 4px;
}

.project-meta span {
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  color: var(--color-text-3);
}
::v-deep .arco-list-item-meta-content {
  flex: 1;
}
</style>
