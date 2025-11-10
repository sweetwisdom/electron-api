/**
 * 格式化时间戳为日期时间字符串
 * @param {number} timestamp - 时间戳（毫秒）
 * @param {string} format - 格式类型：'date' | 'datetime' | 'time' | 'relative'
 * @returns {string}
 */
export function formatTime(timestamp, format = 'datetime') {
  if (!timestamp) return ''

  const date = new Date(timestamp)

  switch (format) {
    case 'date':
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      })

    case 'time':
      return date.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })

    case 'datetime':
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })

    case 'relative':
      return getRelativeTime(timestamp)

    default:
      return date.toLocaleString('zh-CN')
  }
}

/**
 * 获取相对时间（如：刚刚、5分钟前、2小时前等）
 * @param {number} timestamp - 时间戳（毫秒）
 * @returns {string}
 */
function getRelativeTime(timestamp) {
  const now = Date.now()
  const diff = now - timestamp

  if (diff < 0) return '未来'

  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const months = Math.floor(days / 30)
  const years = Math.floor(days / 365)

  if (years > 0) return `${years}年前`
  if (months > 0) return `${months}个月前`
  if (days > 0) return `${days}天前`
  if (hours > 0) return `${hours}小时前`
  if (minutes > 0) return `${minutes}分钟前`
  if (seconds > 0) return `${seconds}秒前`

  return '刚刚'
}

/**
 * 格式化日期为 YYYY-MM-DD 格式
 * @param {number} timestamp - 时间戳（毫秒）
 * @returns {string}
 */
export function formatDate(timestamp) {
  return formatTime(timestamp, 'date')
}

/**
 * 格式化日期时间为 YYYY-MM-DD HH:mm:ss 格式
 * @param {number} timestamp - 时间戳（毫秒）
 * @returns {string}
 */
export function formatDateTime(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

