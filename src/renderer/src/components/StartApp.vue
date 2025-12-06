<template>
  <a-button :loading="loading" @click="startAPP"> 启动记事本 </a-button>
</template>

<script setup>
import { ref } from 'vue'
import { Message } from '@arco-design/web-vue'

const loading = ref(false)

async function startAPP() {
  if (!window.api?.app) {
    Message.error('应用接口不可用')
    return
  }

  loading.value = true

  try {
    // 启动外部程序
    const appPath = 'C://Program Files//Notepad++//notepad++.exe'
    const startResult = await window.api.app.start(appPath)

    if (!startResult.success) {
      Message.error(`启动失败: ${startResult.error}`)
      loading.value = false
      return
    }

    // 等待程序窗口出现
    await new Promise((resolve) => setTimeout(resolve, 1500))

    // 创建工具条窗口
    const toolbarResult = await window.api.app.createToolbar()

    if (toolbarResult.success) {
      Message.success('启动成功，工具条已创建')
    } else {
      Message.error(`工具条创建失败: ${toolbarResult.error}`)
    }
  } catch (error) {
    console.error('Failed to start app:', error)
    Message.error(`启动失败: ${error.message}`)
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped></style>
