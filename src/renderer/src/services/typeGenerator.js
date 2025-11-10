/**
 * 将 JSON 对象转换为 TypeScript 类型定义
 * @param {any} json - JSON 数据
 * @param {string} rootTypeName - 根类型名称
 * @returns {string} TypeScript 类型定义字符串
 */
export function jsonToTsType(json, rootTypeName = 'Root') {
  if (json === null || json === undefined) {
    return `type ${rootTypeName} = null;`
  }

  const interfaces = new Map()
  const processed = new Set()

  function getTypeName(name) {
    // 转换为 PascalCase
    return name
      .replace(/[^a-zA-Z0-9]/g, ' ')
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('')
  }

  function inferType(value, name = 'Item') {
    if (value === null) {
      return 'null'
    }

    if (value === undefined) {
      return 'undefined'
    }

    const valueType = typeof value

    if (valueType === 'string') {
      return 'string'
    }

    if (valueType === 'number') {
      return 'number'
    }

    if (valueType === 'boolean') {
      return 'boolean'
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return 'any[]'
      }

      // 分析数组元素类型
      const elementTypes = new Set()
      value.forEach((item) => {
        const itemType = inferType(item, name)
        elementTypes.add(itemType)
      })

      if (elementTypes.size === 1) {
        const type = Array.from(elementTypes)[0]
        // 如果是接口名，直接返回数组类型
        return `${type}[]`
      } else {
        // 多种类型，使用联合类型
        const types = Array.from(elementTypes)
        return `(${types.join(' | ')})[]`
      }
    }

    if (valueType === 'object') {
      const interfaceName = getTypeName(name)
      if (!processed.has(interfaceName)) {
        processed.add(interfaceName)
        generateInterface(value, interfaceName, interfaces)
      }
      return interfaceName
    }

    return 'any'
  }

  function generateInterface(obj, name, interfaces) {
    if (interfaces.has(name)) {
      return
    }

    const properties = []
    const required = new Set()

    for (const [key, value] of Object.entries(obj)) {
      const propType = inferType(value, key)
      const isOptional = value === null || value === undefined
      properties.push({
        key,
        type: propType,
        optional: isOptional
      })
      if (!isOptional) {
        required.add(key)
      }
    }

    interfaces.set(name, {
      name,
      properties,
      required
    })

    // 递归处理嵌套对象
    for (const [key, value] of Object.entries(obj)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const nestedName = getTypeName(key)
        if (!processed.has(nestedName)) {
          processed.add(nestedName)
          generateInterface(value, nestedName, interfaces)
        }
      } else if (Array.isArray(value) && value.length > 0) {
        // 处理数组中的对象
        const firstItem = value[0]
        if (firstItem && typeof firstItem === 'object') {
          const nestedName = getTypeName(key)
          if (!processed.has(nestedName)) {
            processed.add(nestedName)
            generateInterface(firstItem, nestedName, interfaces)
          }
        }
      }
    }
  }

  // 生成根接口（如果是对象）
  if (typeof json === 'object' && !Array.isArray(json)) {
    generateInterface(json, rootTypeName, interfaces)
  } else {
    // 如果是数组或其他类型，创建一个包装接口
    const rootType = inferType(json, rootTypeName)
    if (Array.isArray(json) && json.length > 0) {
      const elementType = inferType(json[0], rootTypeName)
      interfaces.set(rootTypeName, {
        name: rootTypeName,
        properties: [],
        required: new Set()
      })
    }
  }

  // 生成所有接口定义
  const interfaceDefs = []
  for (const [interfaceName, interfaceData] of interfaces) {
    if (interfaceData.properties.length === 0) {
      // 空接口，跳过或生成空接口
      continue
    }

    const props = interfaceData.properties
      .map((prop) => {
        const optional = !interfaceData.required.has(prop.key) ? '?' : ''
        return `  ${prop.key}${optional}: ${prop.type};`
      })
      .join('\n')

    interfaceDefs.push(`interface ${interfaceName} {\n${props}\n}`)
  }

  // 如果没有接口，返回基本类型
  if (interfaceDefs.length === 0) {
    const rootType = inferType(json, rootTypeName)
    if (rootType === 'null' || rootType === 'undefined') {
      return `type ${rootTypeName} = ${rootType};`
    }
    return `type ${rootTypeName} = ${rootType};`
  }

  return interfaceDefs.join('\n\n')
}

/**
 * 合并两个类型定义（用于多次调用同一接口时的类型合并）
 * @param {string} existingType - 现有的类型定义
 * @param {string} newType - 新的类型定义
 * @returns {string} 合并后的类型定义
 */
export function mergeTypes(existingType, newType) {
  // 这是一个简化的实现，实际应该解析 AST 并合并
  // 这里先返回新类型，后续可以优化
  return newType
}

