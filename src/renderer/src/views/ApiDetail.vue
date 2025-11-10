<template>
  <a-drawer
    v-model:visible="visible"
    :width="800"
    title="接口详情"
    :footer="false"
  >
    <div v-if="api" class="api-detail">
      <!-- 基础信息 -->
      <a-card title="基础信息" class="detail-section">
        <a-descriptions :column="2">
          <a-descriptions-item label="接口名称">{{ api.name }}</a-descriptions-item>
          <a-descriptions-item label="请求方式">
            <a-tag :color="getMethodColor(api.method)">{{ api.method }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="请求路径" :span="2">
            <code>{{ api.path }}</code>
          </a-descriptions-item>
          <a-descriptions-item label="调用次数">{{ api.callCount }}</a-descriptions-item>
          <a-descriptions-item label="更新时间">
            {{ formatTime(api.updatedAt, 'datetime') }}
          </a-descriptions-item>
        </a-descriptions>
      </a-card>

      <!-- 请求参数 -->
      <a-card title="请求参数" class="detail-section">
        <a-tabs>
          <a-tab-pane key="json" title="JSON">
            <pre class="code-block">{{ formatJson(api.requestParams) }}</pre>
          </a-tab-pane>
          <a-tab-pane key="typescript" title="TypeScript">
            <div class="code-header">
              <a-button type="text" size="small" @click="handleCopy(api.requestParamsType)">
                复制
              </a-button>
            </div>
            <pre class="code-block">{{ api.requestParamsType || '暂无类型定义' }}</pre>
          </a-tab-pane>
        </a-tabs>
      </a-card>

      <!-- 响应数据 -->
      <a-card title="响应数据" class="detail-section">
        <a-tabs>
          <a-tab-pane key="json" title="JSON">
            <pre class="code-block">{{ formatJson(api.responseBody) }}</pre>
          </a-tab-pane>
          <a-tab-pane key="typescript" title="TypeScript">
            <div class="code-header">
              <a-button type="text" size="small" @click="handleCopy(api.responseType)">
                复制
              </a-button>
            </div>
            <pre class="code-block">{{ api.responseType || '暂无类型定义' }}</pre>
          </a-tab-pane>
        </a-tabs>
      </a-card>
    </div>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Message } from '@arco-design/web-vue'
import { useApiStore } from '../stores/api.js'
import { formatTime } from '../utils/time.js'

const apiStore = useApiStore()

const visible = ref(false)

const api = computed(() => apiStore.currentApi)

watch(
  () => apiStore.currentApiId,
  (newId) => {
    visible.value = !!newId
  }
)

watch(visible, (newVisible) => {
  if (!newVisible) {
    apiStore.setCurrentApi(null)
  }
})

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

function formatJson(data) {
  if (!data) return '暂无数据'
  try {
    return JSON.stringify(data, null, 2)
  } catch (error) {
    return String(data)
  }
}

async function handleCopy(text) {
  if (!text) {
    Message.warning('没有可复制的内容')
    return
  }

  try {
    await navigator.clipboard.writeText(text)
    Message.success('已复制到剪贴板')
  } catch (error) {
    Message.error('复制失败')
  }
}
</script>

<style scoped>
.api-detail {
  padding-bottom: 20px;
}

.detail-section {
  margin-bottom: 16px;
}

.code-block {
  background: var(--color-fill-2);
  padding: 12px;
  border-radius: 4px;
  overflow-x: auto;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.5;
  margin: 0;
}

.code-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}
</style>

