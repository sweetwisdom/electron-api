import { formatDateTime } from '../utils/time.js'

/**
 * 导出字段配置
 */
export const EXPORT_FIELDS = {
  name: '接口名称',
  method: '请求方式',
  path: '请求路径',
  requestParams: '请求参数（JSON）',
  requestParamsType: '请求参数类型（TypeScript）',
  responseBody: '响应数据（JSON）',
  responseType: '响应数据类型（TypeScript）',
  description: '接口描述',
  updatedAt: '更新时间'
}

/**
 * 生成 Markdown 文档
 * @param {Object} options - 导出选项
 * @param {Array} options.projects - 项目列表
 * @param {Array} options.apis - 接口列表
 * @param {Object} options.selectedFields - 选中的字段（字段名: true/false）
 * @param {string} options.projectName - 项目名称（单项目导出时使用）
 * @returns {string} Markdown 内容
 */
export function generateMarkdown({ projects, apis, selectedFields, projectName }) {
  const lines = []

  // 标题
  lines.push('# 接口文档')
  lines.push('')

  // 导出信息
  lines.push(`> 导出时间：${formatDateTime(Date.now())}`)
  if (projectName) {
    lines.push(`> 项目：${projectName}`)
  } else if (projects.length === 1) {
    lines.push(`> 项目：${projects[0].name}`)
  } else {
    lines.push(`> 项目数：${projects.length}`)
  }
  lines.push('')
  lines.push('---')
  lines.push('')

  // 目录
  if (apis.length > 0) {
    lines.push('## 目录')
    lines.push('')
    apis.forEach((api, index) => {
      const anchor = `${index + 1}-${api.name.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')}`
      lines.push(`- [${index + 1}. ${api.name}](#${anchor})`)
    })
    lines.push('')
    lines.push('---')
    lines.push('')
  }

  // 接口详情
  apis.forEach((api, index) => {
    const anchor = `${index + 1}-${api.name.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')}`
    lines.push(`## ${index + 1}. ${api.name}`)
    lines.push('')
    lines.push(`<a id="${anchor}"></a>`)
    lines.push('')

    // 基础信息
    if (selectedFields.name) {
      lines.push(`**接口名称：** ${api.name}`)
    }
    if (selectedFields.method) {
      lines.push(`**请求方式：** ${api.method}`)
    }
    if (selectedFields.path) {
      lines.push(`**请求路径：** \`${api.path}\``)
    }
    if (selectedFields.updatedAt) {
      lines.push(`**更新时间：** ${formatDateTime(api.updatedAt)}`)
    }
    lines.push('')

    // 请求参数
    if (selectedFields.requestParams && api.requestParams) {
      lines.push('### 请求参数')
      lines.push('')
      lines.push('```json')
      lines.push(formatJson(api.requestParams))
      lines.push('```')
      lines.push('')
    }

    // 请求参数类型
    if (selectedFields.requestParamsType && api.requestParamsType) {
      lines.push('### 请求参数类型')
      lines.push('')
      lines.push('```typescript')
      lines.push(api.requestParamsType)
      lines.push('```')
      lines.push('')
    }

    // 响应数据
    if (selectedFields.responseBody && api.responseBody) {
      lines.push('### 响应数据')
      lines.push('')
      lines.push('```json')
      lines.push(formatJson(api.responseBody))
      lines.push('```')
      lines.push('')
    }

    // 响应数据类型
    if (selectedFields.responseType && api.responseType) {
      lines.push('### 响应数据类型')
      lines.push('')
      lines.push('```typescript')
      lines.push(api.responseType)
      lines.push('```')
      lines.push('')
    }

    // 接口描述
    if (selectedFields.description && api.description) {
      lines.push('### 接口描述')
      lines.push('')
      lines.push(api.description)
      lines.push('')
    }

    // 分隔线
    if (index < apis.length - 1) {
      lines.push('---')
      lines.push('')
    }
  })

  return lines.join('\n')
}

/**
 * 格式化 JSON
 * @param {any} data - 数据
 * @returns {string} 格式化后的 JSON 字符串
 */
function formatJson(data) {
  try {
    return JSON.stringify(data, null, 2)
  } catch (error) {
    return String(data)
  }
}

/**
 * 生成默认文件名
 * @param {string} projectName - 项目名称
 * @returns {string} 文件名
 */
export function generateFilename(projectName) {
  const date = new Date()
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  const name = projectName || '接口文档'
  return `${name}_接口文档_${dateStr}.md`
}

