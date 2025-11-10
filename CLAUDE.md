# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个基于 Electron + Vue 3 + Arco Design 的桌面应用项目，使用 electron-vite 作为构建工具。

## 包管理器

本项目使用 **pnpm** 作为包管理器，请勿使用 npm 或 yarn。

## 常用命令

### 开发

```bash
pnpm install        # 安装依赖
pnpm dev            # 启动开发模式（支持热重载）
pnpm start          # 预览构建后的应用
```

### 代码质量

```bash
pnpm lint           # 运行 ESLint 检查
pnpm format         # 使用 Prettier 格式化代码
```

### 构建和打包

```bash
pnpm build          # 构建项目（不打包）
pnpm build:win      # 构建并打包 Windows 安装程序
pnpm build:mac      # 构建并打包 macOS 应用
pnpm build:linux    # 构建并打包 Linux 应用
pnpm build:unpack   # 构建并生成未打包的目录结构
```

## 架构说明

### 三进程架构

项目遵循 Electron 的三进程架构模式：

1. **Main Process** (`src/main/index.js`)
   - Electron 主进程入口
   - 负责窗口创建、应用生命周期管理
   - 处理 IPC 通信的主进程端
   - 使用 `@electron-toolkit/utils` 提供的优化工具

2. **Preload Script** (`src/preload/index.js`)
   - 预加载脚本，运行在渲染进程的独立上下文中
   - 使用 `contextBridge` 安全地暴露 API 到渲染进程
   - 当前通过 `@electron-toolkit/preload` 暴露 `window.electron` API
   - 自定义 API 通过 `window.api` 对象暴露

3. **Renderer Process** (`src/renderer/`)
   - Vue 3 单页应用
   - 使用 Arco Design Vue 组件库
   - 入口文件：`src/renderer/src/main.js`
   - 支持 `@renderer` 别名指向 `src/renderer/src`

### 构建配置

- **electron-vite** 用于开发和构建，配置文件为 `electron.vite.config.mjs`
- **electron-builder** 用于应用打包，配置文件为 `electron-builder.yml`
- 主进程和预加载脚本使用 `externalizeDepsPlugin` 外部化依赖
- 渲染进程使用 Vite + Vue 插件构建

### IPC 通信模式

- 主进程监听 IPC 事件示例：`ipcMain.on('ping', ...)`
- 预加载脚本通过 `contextBridge` 暴露安全的 API
- 渲染进程通过 `window.electron` 和 `window.api` 访问 Electron API

### 安全设置

- 预加载脚本中启用了 context isolation
- 主进程窗口配置中 `sandbox: false`（注意安全风险）
- 外部链接通过 `shell.openExternal` 在系统浏览器中打开

## 代码规范

- ESLint 配置基于 `@electron-toolkit/eslint-config`
- 使用 Vue 3 推荐规则，但禁用了以下规则：
  - `vue/require-default-prop`: off
  - `vue/multi-word-component-names`: off
- Prettier 集成用于代码格式化

## 开发注意事项

### 添加新的 IPC 通信

1. 在 `src/main/index.js` 中使用 `ipcMain.on/handle` 注册处理器
2. 在 `src/preload/index.js` 的 `api` 对象中暴露对应方法
3. 在渲染进程中通过 `window.api` 调用
