/**
 * 从完整 URL 中提取基础 URL（协议 + 域名 + 端口）
 * @param {string} url - 完整 URL
 * @returns {string} 基础 URL
 */
export function extractBaseUrl(url) {
  try {
    const urlObj = new URL(url)
    return `${urlObj.protocol}//${urlObj.host}`
  } catch (error) {
    console.error('Invalid URL:', url, error)
    return ''
  }
}

/**
 * 从完整 URL 中提取相对路径
 * @param {string} url - 完整 URL
 * @returns {string} 相对路径（包含查询参数）
 */
export function extractPath(url) {
  try {
    const urlObj = new URL(url)
  return urlObj.pathname + urlObj.search
  } catch (error) {
    console.error('Invalid URL:', url, error)
    return url
  }
}

/**
 * 从完整 URL 中提取相对路径（不包含查询参数）
 * @param {string} url - 完整 URL
 * @returns {string} 相对路径
 */
export function extractPathname(url) {
  try {
    const urlObj = new URL(url)
    return urlObj.pathname
  } catch (error) {
    console.error('Invalid URL:', url, error)
    return url
  }
}

/**
 * 从完整 URL 中去除 baseUrl，返回相对路径
 * @param {string} url - 完整 URL
 * @param {string} baseUrl - 基础 URL
 * @returns {string} 相对路径
 */
export function removeBaseUrl(url, baseUrl) {
  if (!baseUrl) {
    return extractPath(url)
  }

  try {
    const urlObj = new URL(url)
    const baseUrlObj = new URL(baseUrl)

    // 如果协议和主机相同，返回路径部分
    if (urlObj.protocol === baseUrlObj.protocol && urlObj.host === baseUrlObj.host) {
      return urlObj.pathname + urlObj.search
    }

    // 否则返回完整路径
    return urlObj.pathname + urlObj.search
  } catch (error) {
    console.error('Invalid URL:', url, baseUrl, error)
    return url
  }
}

/**
 * 判断 URL 是否匹配 baseUrl
 * @param {string} url - 完整 URL
 * @param {string} baseUrl - 基础 URL
 * @returns {boolean}
 */
export function matchesBaseUrl(url, baseUrl) {
  if (!baseUrl) return false

  try {
    const urlObj = new URL(url)
    const baseUrlObj = new URL(baseUrl)

    return urlObj.protocol === baseUrlObj.protocol && urlObj.host === baseUrlObj.host
  } catch (error) {
    console.error('Invalid URL:', url, baseUrl, error)
    return false
  }
}

