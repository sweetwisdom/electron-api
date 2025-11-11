<template>
  <div class="api-list">
    <div class="api-list-header">
      <a-space>
        <a-input-search
          v-model="searchName"
          placeholder="搜索接口..."
          allow-clear
          style="width: 200px"
          @search="handleSearch"
        />
        <a-select
          v-model="filterMethod"
          placeholder="请求方式"
          allow-clear
          style="width: 120px"
          @change="handleFilterChange"
        >
          <a-option value="GET">GET</a-option>
          <a-option value="POST">POST</a-option>
          <a-option value="PUT">PUT</a-option>
          <a-option value="DELETE">DELETE</a-option>
          <a-option value="PATCH">PATCH</a-option>
        </a-select>
        <a-button v-if="selectedKeys.length > 0" @click="handleBatchDelete">
          批量删除 ({{ selectedKeys.length }})
        </a-button>
        <a-button type="primary" @click="handleExport">
          <template #icon>
            <icon-download />
          </template>
          导出
        </a-button>
      </a-space>
    </div>

    <!-- 导出对话框 -->
    <a-modal
      v-model:visible="exportModalVisible"
      title="导出接口文档"
      width="700"
      @ok="handleExportConfirm"
      @cancel="handleExportCancel"
    >
      <a-form :model="exportForm">
        <a-form-item label="选择接口">
          <a-radio-group v-model="exportForm.apiScope" @change="handleApiScopeChange">
            <a-radio value="all">全部接口 ({{ apiStore.apis.length }})</a-radio>
            <a-radio value="selected">已选接口 ({{ selectedKeys.length }})</a-radio>
            <a-radio value="filtered">筛选结果 ({{ apiStore.filteredApis.length }})</a-radio>
            <a-radio value="custom">自定义选择</a-radio>
          </a-radio-group>
        </a-form-item>

        <a-form-item v-if="exportForm.apiScope === 'custom'" label="选择接口列表">
          <div style="max-height: 300px; overflow-y: auto; border: 1px solid var(--color-border); border-radius: 4px; padding: 8px;">
            <a-checkbox-group v-model="exportForm.customSelectedApis" direction="vertical">
              <a-checkbox
                v-for="api in apiStore.filteredApis"
                :key="api.id"
                :value="api.id"
                style="margin-bottom: 8px;"
              >
                <span style="margin-right: 8px;">
                  <a-tag :color="getMethodColor(api.method)" size="small">{{ api.method }}</a-tag>
                </span>
                <span>{{ api.name }}</span>
                <span style="color: var(--color-text-3); margin-left: 8px;">{{ api.path }}</span>
              </a-checkbox>
            </a-checkbox-group>
          </div>
        </a-form-item>

        <a-form-item label="选择字段">
          <a-checkbox-group v-model="exportForm.selectedFields">
            <a-row :gutter="[16, 8]">
              <a-col :span="12" v-for="(label, key) in exportFields" :key="key">
                <a-checkbox :value="key">{{ label }}</a-checkbox>
              </a-col>
            </a-row>
          </a-checkbox-group>
        </a-form-item>
      </a-form>
    </a-modal>

    <div class="api-list-content">
      <a-spin :loading="apiStore.loading">
        <a-table
          :columns="columns"
          :data="apiStore.filteredApis || []"
          :pagination="pagination"
          v-model:selectedKeys="selectedKeys"
          row-key="id"
          @row-click="handleRowClick"
          :row-selection="rowSelection"
        >
          <template #method="{ record }">
            <a-tag :color="getMethodColor(record.method)">
              {{ record.method }}
            </a-tag>
          </template>
          <template #actions="{ record }">
            <a-space>
              <a-button type="text" size="mini" @click.stop="handleViewDetail(record.id)">
                查看
              </a-button>
              <!-- <a-button type="text" size="mini" @click.stop="handleEdit(record.id)">
                编辑
              </a-button> -->
              <a-popconfirm @click.stop content="确定要删除这个接口吗？" @ok="handleDelete(record.id)">
                <a-button type="text" size="mini" status="danger">删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </a-table>
      </a-spin>
    </div>
  </div>
</template>

<script setup>
import { ref, computed ,reactive} from 'vue'
import { Message } from '@arco-design/web-vue'
import { IconDownload } from '@arco-design/web-vue/es/icon'
import { useApiStore } from '../stores/api.js'
import { useProjectStore } from '../stores/project.js'
import { formatTime } from '../utils/time.js'
import { generateMarkdown, generateFilename, EXPORT_FIELDS } from '../services/markdownExporter.js'

const apiStore = useApiStore()
const projectStore = useProjectStore()
const rowSelection = reactive({
      type: 'checkbox',
      showCheckedAll: true,
      onlyCurrent: false,
    });
const searchName = ref('')
const filterMethod = ref(null)
const selectedKeys = ref([])
const exportModalVisible = ref(false)
const exportFields = EXPORT_FIELDS

const exportForm = ref({
  apiScope: 'filtered',
  selectedFields: Object.keys(EXPORT_FIELDS), // 默认全选
  customSelectedApis: [] // 自定义选择的接口ID列表
})

const columns = [
  {
    title: '接口名称',
    dataIndex: 'name',
    width: 200
  },
  {
    title: '请求方式',
    dataIndex: 'method',
    width: 100,
    slotName: 'method'
  },
  {
    title: '请求路径',
    dataIndex: 'path',
    width: 300
  },
  {
    title: '调用次数',
    dataIndex: 'callCount',
    width: 100,
    sortable: {
      sortDirections: ['ascend', 'descend']
    }
  },
  {
    title: '更新时间',
    dataIndex: 'updatedAt',
    width: 180,
    render: ({ record }) => formatTime(record.updatedAt, 'datetime'),
    sortable: {
      sortDirections: ['ascend', 'descend']
    }
  },
  {
    title: '操作',
    slotName: 'actions',
    width: 150,
    fixed: 'right'
  }
]

const pagination = {
  pageSize: 20,
  showTotal: true,
  showPageSize: true
}

// row-selection 已通过 v-model:selectedKeys 直接绑定

function getMethodColor(method) {
  const colors = {
    GET: 'blue',
    POST: 'green',
    PUT: 'orange',
    DELETE: 'red',
    PATCH: 'purple'
  }
  return colors[method] || 'gray'
}

function handleSearch() {
  apiStore.setFilters({ name: searchName.value })
}

function handleFilterChange() {
  apiStore.setFilters({ method: filterMethod.value })
}

function handleRowClick(record) {
  handleViewDetail(record.id)
}

function handleViewDetail(apiId) {
  apiStore.setCurrentApi(apiId)
  // 详情会在 ApiDetail 组件中显示
}

function handleEdit(apiId) {
  // TODO: 实现编辑功能
  Message.info('编辑功能待实现')
}

async function handleDelete(apiId) {
  try {
    await apiStore.deleteApi(apiId)
    Message.success('接口删除成功')
  } catch (error) {
    Message.error(`删除失败: ${error.message}`)
  }
}

async function handleBatchDelete() {
  if (selectedKeys.value.length === 0) {
    Message.warning('请选择要删除的接口')
    return
  }

  try {
    await apiStore.deleteApis(selectedKeys.value)
    selectedKeys.value = []
    Message.success('批量删除成功')
  } catch (error) {
    Message.error(`批量删除失败: ${error.message}`)
  }
}

function handleExport() {
  exportModalVisible.value = true
  // 初始化自定义选择列表
  if (exportForm.value.apiScope === 'custom') {
    exportForm.value.customSelectedApis = []
  }
}

function handleApiScopeChange(value) {
  if (value === 'custom') {
    // 切换到自定义选择时，默认选中当前筛选结果
    exportForm.value.customSelectedApis = apiStore.filteredApis.map((api) => api.id)
  }
}

async function handleExportConfirm() {
  try {
    // 确定要导出的接口
    let apisToExport = []
    if (exportForm.value.apiScope === 'all') {
      apisToExport = apiStore.apis || []
    } else if (exportForm.value.apiScope === 'selected') {
      apisToExport = (apiStore.apis || []).filter((api) => selectedKeys.value.includes(api.id))
    } else if (exportForm.value.apiScope === 'custom') {
      // 自定义选择
      if (exportForm.value.customSelectedApis.length === 0) {
        Message.warning('请至少选择一个接口')
        return
      }
      apisToExport = (apiStore.apis || []).filter((api) =>
        exportForm.value.customSelectedApis.includes(api.id)
      )
    } else {
      // filtered
      apisToExport = apiStore.filteredApis || []
    }

    if (apisToExport.length === 0) {
      Message.warning('没有可导出的接口')
      return
    }

    // 构建选中的字段对象
    const selectedFieldsObj = {}
    Object.keys(EXPORT_FIELDS).forEach((key) => {
      selectedFieldsObj[key] = exportForm.value.selectedFields.includes(key)
    })

    // 获取项目信息
    const projects = []
    const projectIds = new Set(apisToExport.map((api) => api.projectId))
    for (const projectId of projectIds) {
      const project = (projectStore.projects || []).find((p) => p.id === projectId)
      if (project) {
        projects.push(project)
      }
    }

    // 生成 Markdown
    const markdown = generateMarkdown({
      projects,
      apis: apisToExport,
      selectedFields: selectedFieldsObj,
      projectName: projects.length === 1 ? projects[0].name : null
    })

    // 保存文件
    const filename = generateFilename(projects.length === 1 ? projects[0].name : null)
    const result = await window.api.file.saveMarkdown(markdown, filename)

    if (result.success) {
      Message.success('导出成功')
      exportModalVisible.value = false
    } else if (!result.canceled) {
      Message.error(`导出失败: ${result.error}`)
    }
  } catch (error) {
    Message.error(`导出失败: ${error.message}`)
  }
}

function handleExportCancel() {
  exportModalVisible.value = false
}
</script>

<style scoped>
.api-list {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 20px;
  box-sizing: border-box;
}

.api-list-header {
  flex-shrink: 0;
  margin-bottom: 16px;
}

.api-list-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* 确保表格容器不会溢出 */
.api-list-content :deep(.arco-spin) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.api-list-content :deep(.arco-table-container) {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

.api-list-content :deep(.arco-table) {
  width: 100%;
  table-layout: auto;
}
</style>

