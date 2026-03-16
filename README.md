# MemeToken DApp 前端

一个基于 React 和 Web3 的去中心化应用（DApp），用于在 Sepolia 测试网上进行 MemeToken 的交易操作。

## 一、项目描述

本项目是一个 MemeToken 去中心化交易所前端界面，用户可以通过连接 MetaMask 钱包，实现以下功能：

- 连接 MetaMask 钱包
- 查询 MemeToken 余额
- 查看实时价格（基于 Uniswap V2 流动性池）
- 使用 WETH/ETH 购买 MemeToken
- 出售 MemeToken 换取 WETH/ETH

## 二、技术栈

### 1. 核心框架
- **React 19** - 前端框架
- **Vite 7** - 构建工具

### 3. Web3 库
- **ethers.js 6** - 以太坊交互库
- **viem** - 底层以太坊客户端
- **wagmi** - React Hooks for Ethereum
- **Rainbow Kit** - 钱包连接 UI 组件

### 3. 开发工具
- @vitejs/plugin-react - React 插件

## 三、功能

### 1. 钱包集成
- 支持 MetaMask 钱包连接
- 自动检测网络切换
- 显示连接的钱包地址

### 2. 代币交易
- **一键购买**：使用固定金额 ETH 快速购买 MemeToken
- **自定义购买**：自定义 WETH 数量进行兑换
- **一键出售**：出售固定数量 MemeToken
- **自定义出售**：自定义 MemeToken 数量进行兑换

### 3. 实时数据
- 实时显示 MemeToken 余额
- 实时更新 WETH/ETH 余额
- 基于 Uniswap V2 流动性池的实时价格

### 4. 智能合约交互
- 集成 Uniswap V2 Router 进行代币交换
- 支持 `swapExactETHForTokens` 购买
- 支持 `swapExactTokensForETHSupportingFeeOnTransferTokens` 出售
- 自动处理代币授权（approve）

## 四、部署信息

### 合约地址（Sepolia 测试网）
- **MemeToken**: `0xB9b71cd12C9323F947a34dAa9c40733B392D4Cc7`
- **Uniswap V2 Router**: `0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008`
- **Uniswap V2 Pair**: `0xb845F5c60358736391419a92AFfaE3A05D9d3D3A`
- **WETH**: `0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9`

## 五、快速开始

### 1. 环境要求
- Node.js >= 18.x
- npm 或 yarn
- MetaMask 浏览器扩展

### 2. 项目结构

```
meme-frontend/ 
├── src/ 
│ ├── App.jsx # 主应用组件（包含所有业务逻辑） 
│ ├── App.css # 应用样式 
│ ├── main.jsx # 入口文件 
│ ├── index.css # 全局样式 
│ └── assets/ # 静态资源 
├── public/ # 公共资源目录 
├── index.html # HTML 模板 
├── vite.config.js # Vite 配置文件 
├── package.json # 项目依赖配置 
└── README.md # 项目文档
```

### 3. 安装依赖
``` bash
# 安装依赖
npm install

# 启动
npm run dev
```

## 六、使用说明

1. **连接钱包**
    - 点击 "Connect Wallet" 按钮
    - 在 MetaMask 中授权连接
    - 确保网络切换到 Sepolia 测试网

2. **购买 MemeToken**
    - 方式一：直接点击 "Buy 0.01 ETH worth of MEME" 按钮
    - 方式二：输入自定义 WETH 数量，点击 "Swap" 按钮

3. **出售 MemeToken**
    - 方式一：直接点击 "Sell 500 MEME for ETH" 按钮
    - 方式二：输入自定义 MEME 数量，点击 "Swap" 按钮

4. **查看余额和价格**
    - 连接钱包后自动显示当前余额
    - 价格实时更新自 Uniswap 流动性池
