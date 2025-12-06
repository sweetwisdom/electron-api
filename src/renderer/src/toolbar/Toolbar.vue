<template>
  <div class="toolbar-container">
    <div class="toolbar">
      <a-button
        v-for="(icon, index) in icons"
        :key="index"
        class="toolbar-button"
        type="text"
        :title="icon.title"
        @click="handleClick(icon.action)"
      >
        <template #icon>
          <component :is="icon.component" />
        </template>
      </a-button>
    </div>
  </div>
</template>

<script setup>
import { IconArrowLeft, IconHome, IconMenu } from '@arco-design/web-vue/es/icon'

const icons = [
  {
    component: IconArrowLeft,
    title: '返回',
    action: 'back'
  },
  {
    component: IconHome,
    title: '主页',
    action: 'home'
  },
  {
    component: IconMenu,
    title: '菜单',
    action: 'menu'
  }
]

function handleClick(action) {
  console.log('Toolbar action:', action)
  // 这里可以添加具体的功能实现
}
</script>

<style scoped>
.toolbar-container {
  width: 100%;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: transparent;
}

.toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 8px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  min-width: 44px;
}

.toolbar-button {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.2s;
}

.toolbar-button:hover {
  background: rgba(0, 0, 0, 0.05);
  transform: scale(1.1);
}

.toolbar-button :deep(.arco-icon) {
  font-size: 20px;
  color: var(--color-text-1);
}
</style>
