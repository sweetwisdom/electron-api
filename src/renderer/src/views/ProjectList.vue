<template>
  <div class="project-list">
    <div class="project-list-header">
      <a-input-search
        v-model="searchText"
        placeholder="搜索项目..."
        allow-clear
        @search="handleSearch"
      />
      <a-button type="primary" @click="handleCreateProject">
        <template #icon>
          <IconPlus />
        </template>
        新建项目
      </a-button>
    </div>

    <div class="project-list-content">
      <a-spin :loading="projectStore.loading" style="width: 100%;">
        <a-list :data="filteredProjects" >
          <template #item="{ item }">
            <a-list-item
              :class="{ 'project-item-active': item.id === projectStore.currentProjectId }"
              @click="handleSelectProject(item.id)"
              style="width: 100%;"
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
import { Message } from '@arco-design/web-vue'
import { IconPlus, IconMore } from '@arco-design/web-vue/es/icon'
import { useProjectStore } from '../stores/project.js'
import { useApiStore } from '../stores/api.js'
import { formatTime } from '../utils/time.js'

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

onMounted(async () => {
  await projectStore.loadProjects()
  await apiStore.loadApis()
})
</script>

<style scoped>
.project-list {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.project-list-header {
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
}

.project-list-content {
  flex: 1;
  overflow-y: auto;
width: 100%;

}

.project-item-active {
  background: var(--color-primary-light-1);
}

.project-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.project-info {
  font-size: 12px;
  color: var(--color-text-2);
}

.project-base-url {
  margin-bottom: 4px;
  word-break: break-all;
}

.project-meta {
  display: flex;
  gap: 12px;
}
</style>

