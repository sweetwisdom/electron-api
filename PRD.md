# 产品需求文档（PRD）- 接口文档自动化工具

## 一、产品概述

### 1.1 产品定位
基于 Electron 的桌面端接口文档自动收集与管理工具，通过与 Postman 联动，自动记录和整理 API 接口信息，并支持 TypeScript 类型定义生成和 Markdown 文档导出。

### 1.2 目标用户
- 前端开发工程师
- 全栈开发工程师
- 接口文档维护人员

### 1.3 核心价值
- 自动化接口文档收集，减少手动整理工作
- 智能生成 TypeScript 类型定义，提升开发效率
- 灵活的文档导出功能，支持团队协作

---

## 二、功能需求

### 2.1 接口数据接收模块

#### 2.1.1 HTTP 服务
**功能描述：**
启动本地 HTTP 服务，接收来自 Postman 全局后置脚本的接口数据。

**技术实现：**
- 在 Electron 主进程中启动 HTTP Server（建议使用 express 或 http 模块）
- 默认监听端口：`3737`（可在设置中配置）
- 接收路径：`POST /api/collect`

**数据接收格式：**
```typescript
interface PostmanData {
  requestName: string;        // pm.info.requestName
  request: {
    url: string;              // pm.request.url
    method: string;           // pm.request.method
    headers: object;          // pm.request.headers
    body: any;                // pm.request.body
  };
  response: {
    code: number;             // pm.response.code
    status: string;           // pm.response.status
    body: any;                // pm.response.json()
    headers: object;          // pm.response.headers
  };
}
```

**Postman 全局后置脚本示例：**
```javascript
// Postman > Settings > Scripts > Global Scripts > Post-response
const requestData = {
  requestName: pm.info.requestName,
  request: {
    url: pm.request.url.toString(),
    method: pm.request.method,
    headers: pm.request.headers.toObject(),
    body: pm.request.body
  },
  response: {
    code: pm.response.code,
    status: pm.response.status,
    body: pm.response.json(),
    headers: pm.response.headers.toObject()
  }
};

pm.sendRequest({
  url: 'http://localhost:3737/api/collect',
  method: 'POST',
  header: {
    'Content-Type': 'application/json',
  },
  body: {
    mode: 'raw',
    raw: JSON.stringify(requestData)
  }
}, (err, res) => {
  if (err) {
    console.log('转发失败:', err);
  }
});
```

#### 2.1.2 服务状态管理
- 应用启动时自动启动 HTTP 服务
- 系统托盘显示服务运行状态（绿点：运行中，红点：已停止）
- 支持手动启动/停止服务

---

### 2.2 数据存储模块

#### 2.2.1 IndexedDB 设计

**数据库名称：** `api-doc-db`
**版本号：** `1`

**Object Store 1: projects（项目表）**
```typescript
interface Project {
  id: string;               // 主键，UUID
  name: string;             // 项目名称
  baseUrl: string;          // 基础 URL（用于过滤）
  description?: string;     // 项目描述
  createdAt: number;        // 创建时间戳
  updatedAt: number;        // 更新时间戳
}
```
- 主键：`id`
- 索引：`name`

**Object Store 2: apis（接口表）**
```typescript
interface ApiRecord {
  id: string;               // 主键，UUID
  projectId: string;        // 所属项目ID
  name: string;             // 接口名称（requestName）
  path: string;             // 请求路径（去掉 baseUrl 后的相对路径）
  method: string;           // 请求方式（GET/POST/PUT/DELETE等）

  // 请求信息
  requestParams: any;       // 请求参数原始数据
  requestParamsType: string;// 请求参数 TS 类型定义

  // 响应信息
  responseBody: any;        // 响应数据原始结构
  responseType: string;     // 响应数据 TS 类型定义

  // 元数据
  tags?: string[];          // 标签（可用于分类）
  description?: string;     // 接口描述
  createdAt: number;        // 首次记录时间
  updatedAt: number;        // 最后更新时间
  callCount: number;        // 调用次数统计
}
```
- 主键：`id`
- 索引：`projectId`, `path`, `method`, `name`

#### 2.2.2 数据处理逻辑
1. **接收到接口数据时：**
   - 根据 `baseUrl` 自动匹配或创建项目
   - 根据 `path + method` 判断接口是否已存在
   - 若已存在：更新数据，增加 `callCount`
   - 若不存在：创建新记录

2. **路径提取规则：**
   - 从完整 URL 中提取相对路径
   - 示例：`https://api.example.com/v1/user/login` → `/v1/user/login`
   - 支持自动识别并去除配置的 `baseUrl`

---

### 2.3 类型分析模块

#### 2.3.1 TypeScript 类型生成
**功能描述：**
参考 `json-to-ts` 的实现，将 JSON 数据结构转换为 TypeScript 类型定义。

**核心算法：**
```typescript
/**
 * 将 JSON 对象转换为 TS 类型定义
 * @param json - JSON 数据
 * @param typeName - 类型名称
 * @returns TypeScript 类型定义字符串
 */
function jsonToTsType(json: any, typeName: string): string;
```

**实现要点：**
1. **基础类型识别：**
   - `string`, `number`, `boolean`, `null`, `undefined`

2. **复杂类型处理：**
   - 数组：分析数组元素类型，生成 `Type[]` 或 `Array<Type>`
   - 对象：递归分析对象属性，生成 interface 定义
   - 嵌套对象：自动提取为独立的 interface

3. **可选属性处理：**
   - 根据多次调用的数据对比，标记可选属性（`?`）

4. **类型合并：**
   - 多次调用同一接口时，合并类型定义
   - 示例：第一次返回 `{ name: string }`，第二次返回 `{ name: string, age: number }`
   - 结果：`{ name: string, age?: number }`

**生成示例：**
```typescript
// 输入（请求参数）
{
  "username": "admin",
  "password": "123456",
  "remember": true
}

// 输出
interface LoginRequest {
  username: string;
  password: string;
  remember: boolean;
}

// 输入（响应数据）
{
  "code": 0,
  "message": "success",
  "data": {
    "userId": 1001,
    "token": "xxx",
    "userInfo": {
      "name": "张三",
      "avatar": "https://..."
    }
  }
}

// 输出
interface LoginResponse {
  code: number;
  message: string;
  data: LoginResponseData;
}

interface LoginResponseData {
  userId: number;
  token: string;
  userInfo: UserInfo;
}

interface UserInfo {
  name: string;
  avatar: string;
}
```

#### 2.3.2 类型命名规则
- 请求参数类型：`{接口名称}Request`（驼峰命名）
- 响应数据类型：`{接口名称}Response`
- 嵌套对象类型：根据属性名生成，如 `UserInfo`, `OrderDetail`

#### 2.3.3 第三方库选择
建议使用以下库之一：
- `json-to-ts`（npm 包）
- `quicktype`（支持多种语言）
- 自研算法（基于 AST 分析）

---

### 2.4 接口管理模块

#### 2.4.1 项目管理
**界面布局：**
- 左侧：项目列表树
- 右侧：接口列表表格

**功能点：**
1. **项目列表：**
   - 显示所有项目
   - 支持手动创建/编辑/删除项目
   - 支持搜索项目

2. **项目详情：**
   - 项目名称、BaseURL、描述
   - 接口数量统计
   - 最后更新时间

#### 2.4.2 接口列表
**表格列：**
| 列名 | 说明 | 宽度 | 操作 |
|------|------|------|------|
| 接口名称 | requestName | 200px | 可编辑 |
| 请求方式 | GET/POST等 | 80px | 只读 |
| 请求路径 | 相对路径 | 300px | 可编辑 |
| 调用次数 | callCount | 80px | 只读 |
| 更新时间 | 格式化时间 | 150px | 只读 |
| 操作 | 查看/编辑/删除 | 120px | - |

**功能点：**
1. **搜索与筛选：**
   - 按接口名称搜索
   - 按请求方式筛选
   - 按标签筛选

2. **排序：**
   - 支持按调用次数、更新时间排序

3. **批量操作：**
   - 批量删除
   - 批量打标签
   - 批量导出

#### 2.4.3 接口详情
**展示内容：**
1. **基础信息：**
   - 接口名称、请求方式、路径
   - 标签、描述（可编辑）

2. **请求参数：**
   - JSON 格式展示原始数据
   - TypeScript 类型定义（可复制）

3. **响应数据：**
   - JSON 格式展示原始数据
   - TypeScript 类型定义（可复制）

4. **历史记录：**
   - 最近 10 次调用的参数和响应
   - 支持对比查看

**交互设计：**
- 使用 Arco Design 的 `Drawer` 组件展示详情
- 代码高亮使用 `highlight.js` 或 `prism.js`
- 支持一键复制类型定义

---

### 2.5 导出功能模块

#### 2.5.1 导出流程
1. **选择项目：** 在项目列表中勾选要导出的项目
2. **选择接口：** 在接口列表中勾选要导出的接口（默认全选）
3. **选择字段：** 勾选要导出的字段（默认全选）
4. **生成文档：** 生成 Markdown 文件
5. **保存文件：** 选择保存路径

#### 2.5.2 字段选择
**可选字段：**
- [ ] 接口名称
- [ ] 请求方式
- [ ] 请求路径
- [ ] 请求参数（JSON）
- [ ] 请求参数类型（TypeScript）
- [ ] 响应数据（JSON）
- [ ] 响应数据类型（TypeScript）
- [ ] 接口描述
- [ ] 更新时间

**默认勾选：** 全部字段

#### 2.5.3 Markdown 格式
**文档结构：**
```markdown
# 接口文档

> 导出时间：2025-11-10 15:30:00
> 项目：用户管理系统

---

## 目录

- [1. 用户登录](#1-用户登录)
- [2. 获取用户信息](#2-获取用户信息)

---

## 1. 用户登录

**接口名称：** 用户登录
**请求方式：** POST
**请求路径：** `/api/v1/user/login`
**更新时间：** 2025-11-10 14:20:00

### 请求参数

```json
{
  "username": "admin",
  "password": "123456",
  "remember": true
}
```

### 请求参数类型

```typescript
interface LoginRequest {
  username: string;
  password: string;
  remember: boolean;
}
```

### 响应数据

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "userId": 1001,
    "token": "xxx"
  }
}
```

### 响应数据类型

```typescript
interface LoginResponse {
  code: number;
  message: string;
  data: LoginResponseData;
}

interface LoginResponseData {
  userId: number;
  token: string;
}
```

---

## 2. 获取用户信息

...
```

#### 2.5.4 导出选项
- **单项目导出：** 导出单个项目的所有接口
- **多项目导出：** 生成多个 Markdown 文件或合并为一个文件
- **文件命名：** `{项目名称}_接口文档_{日期}.md`

---

## 三、非功能需求

### 3.1 性能要求
- HTTP 服务响应时间 < 100ms
- IndexedDB 查询响应时间 < 50ms
- 单次导出 100+ 接口 < 3s

### 3.2 用户体验
- 接收到接口数据时，显示系统通知
- 导出进度实时展示
- 操作失败时提供明确的错误提示

### 3.3 数据安全
- IndexedDB 数据本地存储，不上传云端
- 支持数据导出备份（JSON 格式）
- 支持数据导入恢复

### 3.4 扩展性
- 预留插件系统接口
- 支持自定义类型生成规则
- 支持自定义导出模板

---

## 四、技术方案

### 4.1 技术栈
- **框架：** Electron + Vue 3 + Arco Design
- **构建工具：** electron-vite
- **数据库：** IndexedDB（使用 `idb` 封装库）
- **HTTP 服务：** Express.js
- **类型生成：** json-to-ts 或自研
- **代码高亮：** highlight.js
- **文件操作：** Node.js fs 模块

### 4.2 架构设计

#### 4.2.1 主进程职责
- 启动 HTTP 服务（Express）
- 处理文件保存（Markdown 导出）
- 系统托盘管理
- IPC 通信处理

#### 4.2.2 渲染进程职责
- 用户界面展示（Vue 3 + Arco Design）
- IndexedDB 数据操作
- 类型生成逻辑
- Markdown 内容生成

#### 4.2.3 IPC 通信设计
```typescript
// 主进程 → 渲染进程
'server:status'        // 服务状态变化
'api:received'         // 接收到新接口数据

// 渲染进程 → 主进程
'server:start'         // 启动服务
'server:stop'          // 停止服务
'file:saveMarkdown'    // 保存 Markdown 文件
'file:exportBackup'    // 导出备份
'file:importBackup'    // 导入备份
```

### 4.3 目录结构
```
src/
├── main/
│   ├── index.js              # 主进程入口
│   ├── server.js             # HTTP 服务
│   └── ipc-handlers.js       # IPC 处理器
├── preload/
│   └── index.js              # 预加载脚本
└── renderer/
    ├── src/
    │   ├── views/            # 页面组件
    │   │   ├── ProjectList.vue
    │   │   ├── ApiList.vue
    │   │   └── ApiDetail.vue
    │   ├── services/         # 业务逻辑
    │   │   ├── db.js         # IndexedDB 封装
    │   │   ├── typeGenerator.js  # 类型生成
    │   │   └── markdownExporter.js  # Markdown 导出
    │   ├── stores/           # 状态管理（Pinia）
    │   │   ├── project.js
    │   │   └── api.js
    │   └── utils/            # 工具函数
    │       ├── url.js        # URL 解析
    │       └── time.js       # 时间格式化
    └── ...
```

---

## 五、开发计划

### 5.1 阶段划分

**Phase 1：核心功能（2周）**
- [ ] HTTP 服务搭建
- [ ] IndexedDB 设计与实现
- [ ] 基础 UI 框架搭建
- [ ] 接口数据接收与存储

**Phase 2：类型生成（1周）**
- [ ] JSON to TypeScript 算法实现
- [ ] 类型合并逻辑
- [ ] 类型展示与复制功能

**Phase 3：接口管理（1周）**
- [ ] 项目管理界面
- [ ] 接口列表与详情
- [ ] 搜索、筛选、排序功能

**Phase 4：导出功能（1周）**
- [ ] Markdown 生成逻辑
- [ ] 字段选择与配置
- [ ] 文件保存与通知

**Phase 5：优化与测试（1周）**
- [ ] 性能优化
- [ ] 用户体验优化
- [ ] 完整测试与 bug 修复

### 5.2 优先级
- P0（必须）：接口接收、数据存储、基础展示、Markdown 导出
- P1（重要）：类型生成、搜索筛选、批量操作
- P2（可选）：历史记录、数据备份、自定义模板

---

## 六、UI 设计要点

### 6.1 主界面布局
```
┌─────────────────────────────────────────────────────┐
│  接口文档工具            [服务状态: ●运行中]  [-][□][×]│
├─────────────┬───────────────────────────────────────┤
│             │  🔍 搜索接口...        [导出] [设置]   │
│  📁 项目列表 ├───────────────────────────────────────┤
│  ├─ 用户系统 │  接口名称    方式  路径         调用  │
│  │  └─ 20个 │  ──────────────────────────────────  │
│  ├─ 订单系统 │  ☑ 用户登录  POST  /user/login   12  │
│  │  └─ 35个 │  ☑ 获取信息  GET   /user/info     8  │
│  └─ 商品系统 │  ☑ 商品列表  GET   /goods/list   25  │
│     └─ 18个 │  ☐ 创建订单  POST  /order/create  5  │
│             │  ...                                  │
│             │                                       │
│  [+ 新建项目]│  [已选 3 项]              第 1/5 页  │
└─────────────┴───────────────────────────────────────┘
```

### 6.2 配色方案
- 主色调：Arco Design 默认蓝色 `#165DFF`
- 成功：绿色 `#00B42A`
- 警告：橙色 `#FF7D00`
- 错误：红色 `#F53F3F`
- 背景：`#F7F8FA`（浅灰）

### 6.3 交互细节
- 接口列表支持拖拽排序
- 双击接口名称快速查看详情
- 右键菜单提供快捷操作
- 导出进度使用 Progress 组件展示

---

## 七、附录

### 7.1 参考资料
- [Electron 官方文档](https://www.electronjs.org/)
- [IndexedDB API](https://developer.mozilla.org/zh-CN/docs/Web/API/IndexedDB_API)
- [json-to-ts](https://www.npmjs.com/package/json-to-ts)
- [Arco Design Vue](https://arco.design/vue)

### 7.2 术语表
- **BaseURL：** 接口的基础路径，如 `https://api.example.com`
- **相对路径：** 去除 BaseURL 后的路径，如 `/v1/user/login`
- **类型定义：** TypeScript 的 interface 或 type 声明

### 7.3 风险与挑战
1. **跨域问题：** Postman 发送请求到本地服务可能遇到跨域限制
   - 解决方案：HTTP 服务设置 CORS 允许所有来源

2. **复杂类型推断：** 嵌套层级深、类型多变的数据结构难以准确推断
   - 解决方案：支持手动编辑类型定义

3. **性能瓶颈：** 大量接口数据的存储和查询
   - 解决方案：IndexedDB 索引优化、虚拟滚动

---

## 八、总结

本产品通过 Electron 桌面应用 + Postman 联动的方式，实现了接口文档的自动化收集与管理。核心亮点包括：
1. **自动化收集：** 无需手动整理，开发过程中自动记录
2. **类型生成：** 智能生成 TypeScript 类型定义，提升开发体验
3. **灵活导出：** 支持自定义字段的 Markdown 文档导出

该工具能够显著提升前端开发团队的接口对接效率，减少重复劳动，是一款实用的开发辅助工具。
