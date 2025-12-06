# 原生模块编译问题修复指南

## 问题描述

`node-window-manager` 依赖的原生模块 `extract-file-icon` 编译失败，错误信息：
```
ModuleNotFoundError: No module named 'distutils'
```

这是因为 Python 3.12+ 移除了 `distutils` 模块。

## 解决方案

### 方案 1：安装 Python 3.11 或更早版本（推荐）

1. 下载并安装 Python 3.11：https://www.python.org/downloads/
2. 确保 Python 在系统 PATH 中
3. 重新运行编译命令：
   ```bash
   pnpm exec electron-builder install-app-deps
   ```

### 方案 2：使用预编译的二进制文件

如果系统已有预编译的二进制文件，可以跳过编译步骤。

### 方案 3：临时禁用原生模块功能

代码已经添加了优雅降级处理，在原生模块不可用时会显示错误提示，但不会导致应用崩溃。

## 验证修复

运行以下命令验证原生模块是否可用：

```bash
pnpm dev
```

如果看到错误提示，说明需要修复编译环境。如果应用正常启动，说明模块已正确编译。

## 注意事项

- Windows 用户需要安装 Visual Studio Build Tools 或完整的 Visual Studio
- macOS 用户需要安装 Xcode Command Line Tools
- Linux 用户需要安装 `build-essential` 和 `python3-dev`
