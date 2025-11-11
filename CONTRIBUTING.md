## 🛠 开发文档

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- pnpm >= 8.0.0

### 安装依赖

```bash
pnpm install
```

### 开发模式

```bash
pnpm dev
```

### 构建应用

```bash
# Windows
pnpm build:win

# macOS
pnpm build:mac

# Linux
pnpm build:linux

# 仅构建不打包
pnpm build
```

---

### 技术栈

- **框架：** Electron 38.1.2 + Vue 3.5.21
- **UI 组件库：** Arco Design Vue 2.57.0
- **构建工具：** electron-vite 4.0.1
- **打包工具：** electron-builder 25.1.8
- **数据库：** IndexedDB（浏览器内置）
- **HTTP 服务：** Express.js（待实现）
- **类型生成：** json-to-ts（待集成）

### 项目结构

```
src/
├── main/                   # 主进程
│   ├── index.js           # 主进程入口
│   ├── server.js          # HTTP 服务（待实现）
│   └── ipc-handlers.js    # IPC 处理器（待实现）
├── preload/               # 预加载脚本
│   └── index.js           # 预加载入口
└── renderer/              # 渲染进程
    ├── src/
    │   ├── views/         # 页面组件
    │   ├── services/      # 业务逻辑
    │   │   ├── db.js      # IndexedDB 封装（待实现）
    │   │   ├── typeGenerator.js  # 类型生成（待实现）
    │   │   └── markdownExporter.js  # Markdown 导出（待实现）
    │   ├── stores/        # 状态管理
    │   └── utils/         # 工具函数
    └── index.html         # 应用入口
```

### 常用命令

```bash
# 安装依赖
pnpm install

# 开发模式（支持热重载）
pnpm dev

# 代码检查
pnpm lint

# 代码格式化
pnpm format

# 构建项目
pnpm build

# 预览构建结果
pnpm start

# 打包应用（未打包目录）
pnpm build:unpack
```

### IPC 通信接口

**主进程 → 渲染进程：**

```javascript
'server:status' // 服务状态变化
'api:received' // 接收到新接口数据
```

**渲染进程 → 主进程：**

```javascript
'server:start' // 启动服务
'server:stop' // 停止服务
'file:saveMarkdown' // 保存 Markdown 文件
'file:exportBackup' // 导出备份
'file:importBackup' // 导入备份
```

### IndexedDB 数据结构

**数据库：** `api-doc-db`

**表 1: projects（项目表）**

```typescript
interface Project {
  id: string // 主键
  name: string // 项目名称
  baseUrl: string // 基础 URL
  description?: string // 项目描述
  createdAt: number // 创建时间
  updatedAt: number // 更新时间
}
```

**表 2: apis（接口表）**

```typescript
interface ApiRecord {
  id: string // 主键
  projectId: string // 所属项目
  name: string // 接口名称
  path: string // 请求路径
  method: string // 请求方式
  requestParams: any // 请求参数
  requestParamsType: string // 请求参数类型
  responseBody: any // 响应数据
  responseType: string // 响应类型
  tags?: string[] // 标签
  description?: string // 描述
  createdAt: number // 创建时间
  updatedAt: number // 更新时间
  callCount: number // 调用次数
}
```

### 开发规范

- 使用 ESLint + Prettier 保持代码风格统一
- Vue 3 组件使用 `<script setup>` 语法
- 提交代码前运行 `pnpm lint` 和 `pnpm format`
- 遵循 [CLAUDE.md](./CLAUDE.md) 中的开发指南

---

## 📋 开发计划

### Phase 1：核心功能（进行中）

- [ ] HTTP 服务搭建
- [ ] IndexedDB 设计与实现
- [ ] 基础 UI 框架搭建
- [ ] 接口数据接收与存储

### Phase 2：类型生成

- [ ] JSON to TypeScript 算法实现
- [ ] 类型合并逻辑
- [ ] 类型展示与复制功能

### Phase 3：接口管理

- [ ] 项目管理界面
- [ ] 接口列表与详情
- [ ] 搜索、筛选、排序功能

### Phase 4：导出功能

- [ ] Markdown 生成逻辑
- [ ] 字段选择与配置
- [ ] 文件保存与通知

### Phase 5：优化与测试

- [ ] 性能优化
- [ ] 用户体验优化
- [ ] 完整测试与 bug 修复

---

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request！

### 开发流程

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

---

## 🔗 相关链接

- [Electron 官方文档](https://www.electronjs.org/)
- [Vue 3 官方文档](https://cn.vuejs.org/)
- [Arco Design Vue](https://arco.design/vue)
- [electron-vite](https://electron-vite.org/)
- [产品需求文档 (PRD)](./PRD.md)
- [开发指南 (CLAUDE.md)](./CLAUDE.md)
