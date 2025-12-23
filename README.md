# MyRA Website - 全栈应用

MyRA 是一个基于 AI 的研究分析平台，使用道德 AI 将文档、转录稿和论文转化为可靠的研究洞察。

## ⚡ 快速开始（Ubuntu）

```bash
# 首次部署
./auto-deploy.sh

# 日常使用 - 启动服务器
./start.sh start

# 查看状态
./start.sh status

# 停止服务器
./start.sh stop

# 查看日志
./start.sh logs
```

更多详细信息请查看下方完整文档。

## ✨ 功能特性

### 前端
- **现代化响应式设计**：适配所有设备的专业界面
- **交互式组件**：流畅动画、悬停效果和用户友好的导航
- **实时通知**：Toast 通知提供用户反馈
- **认证系统**：带表单验证的登录/注册模态框
- **新闻订阅集成**：与后端 API 集成的邮件订阅

### 后端
- **RESTful API**：完整的应用功能 API
- **用户认证**：基于 JWT 的安全密码哈希认证
- **文件处理**：支持 PDF、DOC、DOCX、TXT、CSV 文件
- **AI 分析**：支持本地模型（Ollama）和云端模型（OpenAI GPT-4）
- **邮件系统**：新闻订阅管理和用户通知
- **数据库**：MongoDB + Mongoose ODM
- **安全特性**：速率限制、输入验证、CORS 保护

### AI 分析类型
- **主题分析**：从定性数据中提取主题和模式
- **定量分析**：统计分析和频率计数
- **综合分析**：结合主题和定量洞察

## 📋 系统要求

### Ubuntu/Linux
- Node.js 18+ 和 npm
- MongoDB 5.0+（或 Docker）
- （可选）Ollama（用于本地 AI 模型）
  ```bash
  # 安装 Ollama
  curl -fsSL https://ollama.com/install.sh | sh
  
  # 拉取模型（推荐 qwen2.5）
  ollama pull qwen2.5:latest
  
  # 启动 Ollama（通常自动启动）
  ollama serve
  ```

### Windows
- Node.js 18+ 和 npm
- MongoDB 5.0+（或 Docker）
- （可选）Ollama（用于本地 AI 模型）
  - 访问 https://ollama.com/download 下载安装
  - 打开命令提示符，运行：`ollama pull qwen2.5:latest`
  - Ollama 服务通常会自动启动

## 🚀 快速开始

### Ubuntu/Linux 部署

#### 方法一：一键自动部署（首次部署）

```bash
# 给脚本添加执行权限
chmod +x auto-deploy.sh

# 运行自动部署脚本
./auto-deploy.sh
```

脚本会自动：
- 检测并安装 Node.js（如果未安装）
- 检测并安装 MongoDB（如果未安装）
- 配置 npm 镜像源（解决网络问题）
- 安装项目依赖
- 创建必要的目录
- 配置环境变量
- 启动应用

#### 方法二：快速启动/停止（日常使用，推荐）

部署完成后，可以使用 `start.sh` 脚本快速管理服务器：

```bash
# 给脚本添加执行权限（首次使用）
chmod +x start.sh

# 启动服务器
./start.sh start

# 停止服务器
./start.sh stop

# 重启服务器
./start.sh restart

# 查看服务器状态
./start.sh status

# 查看服务器日志
./start.sh logs

# 查看帮助信息
./start.sh help
```

**快速启动示例：**
```bash
# 启动服务器（会自动检查环境、MongoDB、端口等）
./start.sh start

# 输出示例：
# 🚀 启动 MyRA 服务器...
# ✅ 服务器启动成功！
# 🌐 访问地址:
#   本地访问: http://localhost:3000
#   局域网访问: http://10.0.25.87:3000
```

**查看状态：**
```bash
./start.sh status

# 输出示例：
# 📊 服务器状态
# ✅ 服务器运行中
# ✅ 端口 3000 正在监听
# ✅ API 健康检查通过
```

**查看日志：**
```bash
# 查看最后 50 行日志
./start.sh logs

# 或实时查看日志
tail -f /tmp/myra-server.log
```

#### 方法三：手动部署

1. **安装 Node.js**
```bash
# 使用 NodeSource 安装 Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node --version
npm --version
```

2. **安装 MongoDB**
```bash
# 添加 MongoDB 官方仓库
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# 启动 MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

或者使用 Docker：
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

3. **安装项目依赖**
```bash
# 配置 npm 镜像源（可选，解决网络问题）
npm config set registry https://registry.npmmirror.com

# 安装依赖
npm install
```

4. **配置环境变量**
```bash
# 复制环境变量模板
cp env.example .env

# 编辑环境变量
nano .env
```

5. **启动应用**
```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

### Windows 部署

#### 方法一：使用批处理脚本（推荐）

1. **双击运行 `start-windows.bat`**

脚本会自动：
- 检查 Node.js 和 MongoDB 是否安装
- 创建环境变量文件（如果不存在）
- 安装项目依赖
- 创建必要目录
- 启动应用

#### 方法二：手动部署

1. **安装 Node.js**
   - 访问 https://nodejs.org/
   - 下载并安装 Node.js 18+ LTS 版本
   - 验证安装：打开命令提示符，运行 `node --version`

2. **安装 MongoDB**
   - 访问 https://www.mongodb.com/try/download/community
   - 下载并安装 MongoDB Community Edition
   - 或使用 Docker：`docker run -d -p 27017:27017 mongo`

3. **安装项目依赖**
```cmd
# 在项目目录打开命令提示符
npm install
```

4. **配置环境变量**
```cmd
# 复制环境变量模板
copy env.example .env

# 使用记事本编辑 .env 文件
notepad .env
```

5. **启动应用**
```cmd
# 开发模式
npm run dev

# 生产模式
npm start
```

## ⚙️ 环境变量配置

创建 `.env` 文件（从 `env.example` 复制），并配置以下变量：

### 基础配置
```env
NODE_ENV=development
PORT=3000
CLIENT_URL=http://localhost:3000
```

### 数据库配置
```env
MONGODB_URI=mongodb://localhost:27017/myra-website
```

### JWT 配置
```env
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
```

### AI 模型配置

#### 选项 1：使用本地模型（Ollama，推荐）
```env
USE_LOCAL_MODEL=true
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:latest
```

**安装和配置 Ollama：**

1. **Ubuntu/Linux 安装：**
```bash
# 安装 Ollama
curl -fsSL https://ollama.com/install.sh | sh

# 验证安装
ollama --version

# 拉取模型（推荐使用 qwen2.5）
ollama pull qwen2.5:latest

# 查看已安装的模型
ollama list

# 启动 Ollama 服务（通常安装后自动启动）
ollama serve

# 如果服务未自动启动，可以设置为系统服务
# 创建服务文件（需要 root 权限）
sudo systemctl enable ollama
sudo systemctl start ollama
```

2. **Windows 安装：**
- 访问 https://ollama.com/download 下载安装程序
- 运行安装程序完成安装
- 打开命令提示符或 PowerShell，运行：
```cmd
# 拉取模型
ollama pull qwen2.5:latest

# 查看已安装的模型
ollama list

# 启动服务（通常自动启动）
ollama serve
```

3. **验证 Ollama 运行：**
```bash
# 检查 Ollama API 是否可访问
curl http://localhost:11434/api/tags

# 或测试聊天功能
ollama run qwen2.5:latest "你好"
```

#### 选项 2：使用云端模型（OpenAI）
```env
USE_LOCAL_MODEL=false
OPENAI_API_KEY=your-openai-api-key-here
```

### 邮件配置（可选）
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

## 🚀 快速启动（Ubuntu）

### 使用 start.sh 脚本（推荐）

```bash
# 启动服务器
./start.sh start

# 停止服务器
./start.sh stop

# 重启服务器
./start.sh restart

# 查看状态
./start.sh status

# 查看日志
./start.sh logs
```

脚本会自动：
- ✅ 检查 Node.js、npm、MongoDB 环境
- ✅ 检查端口占用情况
- ✅ 创建必要的目录
- ✅ 启动/停止服务器
- ✅ 显示访问地址和状态信息

### 使用 npm 命令

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

## 🌐 访问应用

部署完成后，通过以下地址访问：

- **本地访问**: http://localhost:3000
- **局域网访问**: http://你的IP地址:3000
  - Ubuntu: 运行 `hostname -I` 查看 IP，或使用 `./start.sh status` 查看
  - Windows: 运行 `ipconfig` 查看 IP

### 外网访问（无域名）

如果需要从外网访问，可以使用以下工具：

1. **ngrok**（推荐）
```bash
# 安装 ngrok
# Ubuntu: https://ngrok.com/download
# Windows: 下载 ngrok.exe

# 启动隧道
ngrok http 3000
```

2. **frp**（内网穿透）
```bash
# 配置 frp 客户端连接到 frp 服务器
```

3. **cpolar**
```bash
# 安装 cpolar
# 启动隧道
cpolar http 3000
```

## 📡 API 端点

### 认证
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/logout` - 用户登出
- `GET /api/auth/me` - 获取当前用户

### 文件管理
- `POST /api/files/upload` - 上传文件
- `GET /api/files` - 获取用户文件列表
- `GET /api/files/:id` - 获取文件详情
- `DELETE /api/files/:id` - 删除文件

### 分析
- `POST /api/analysis/run` - 创建并运行分析
- `GET /api/analysis` - 获取用户分析列表
- `GET /api/analysis/:id` - 获取分析详情
- `GET /api/analysis/:id/results` - 获取分析结果

### 新闻订阅
- `POST /api/newsletter/subscribe` - 订阅新闻
- `POST /api/newsletter/unsubscribe` - 取消订阅

### 系统
- `GET /api/health` - 健康检查

## 🔧 开发

### 可用脚本
```bash
npm start          # 启动生产服务器
npm run dev        # 启动开发服务器（自动重启）
npm test           # 运行测试
```

### 文件处理支持
- **PDF**: 使用 pdf-parse 提取文本
- **Word 文档**: DOC/DOCX 处理（使用 mammoth）
- **文本文件**: 纯文本文件
- **CSV**: 结构化数据处理

## 🐳 Docker 部署（可选）

### 使用 Docker Compose
```bash
# 构建并启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

## 🔒 安全特性

- **认证**: 基于 JWT 的安全认证，使用安全 Cookie
- **密码安全**: bcrypt 哈希，可配置轮数
- **速率限制**: API 速率限制防止滥用
- **输入验证**: 全面的输入验证和清理
- **CORS 保护**: 可配置的 CORS 策略
- **安全头**: Helmet.js 安全头
- **XSS 保护**: 跨站脚本攻击防护
- **MongoDB 注入防护**: NoSQL 注入防护
- **文件上传安全**: 文件类型验证和大小限制

## 📊 数据库模型

### User（用户）
- 个人信息（姓名、邮箱、密码）
- 个人资料（组织、研究领域、简介）
- 偏好设置（通知、语言、新闻订阅）
- 订阅信息
- 认证令牌

### File（文件）
- 文件元数据（名称、大小、类型、路径）
- 处理状态和内容
- 用户所有权和权限
- 分析历史和标签

### Analysis（分析）
- 研究问题和设置
- 文件关联和结果
- 处理信息和统计
- 公开/私有可见性设置

### Newsletter（新闻订阅）
- 邮件订阅和偏好
- 验证和状态跟踪
- 邮件历史和统计

## 🚀 生产部署

### 生产环境检查清单

1. ✅ 设置 `NODE_ENV=production`
2. ✅ 使用强 JWT 密钥
3. ✅ 配置生产 MongoDB URI
4. ✅ 设置邮件服务
5. ✅ 配置 AI API 密钥（如果使用云端模型）
6. ✅ 设置文件存储（本地或云存储）
7. ✅ 配置反向代理（Nginx）
8. ✅ 设置 SSL 证书
9. ✅ 配置监控和日志
10. ✅ 设置备份策略

### 使用 PM2 管理进程（Ubuntu）

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start server.js --name myra-website

# 设置开机自启
pm2 startup
pm2 save

# 查看状态
pm2 status

# 查看日志
pm2 logs myra-website
```

## 🆘 常见问题

### 端口被占用
```bash
# Ubuntu/Linux
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <进程ID> /F
```

### MongoDB 连接失败
- 检查 MongoDB 是否运行：`sudo systemctl status mongod`（Ubuntu）
- 检查连接字符串是否正确
- 检查防火墙设置

### npm 安装失败
- 配置 npm 镜像源：`npm config set registry https://registry.npmmirror.com`
- 清除缓存：`npm cache clean --force`
- 使用 `--legacy-peer-deps` 标志

### 前端页面显示异常
- 清除浏览器缓存
- 硬刷新页面（Ctrl+Shift+R 或 Cmd+Shift+R）
- 检查浏览器控制台错误

### Ollama 连接失败
- **检查 Ollama 是否运行：**
  ```bash
  # Ubuntu/Linux
  systemctl status ollama
  # 或
  pgrep ollama
  
  # 如果未运行，启动它
  ollama serve
  # 或
  sudo systemctl start ollama
  ```

- **检查 API 是否可访问：**
  ```bash
  curl http://localhost:11434/api/tags
  ```

- **检查环境变量配置：**
  - 确保 `.env` 文件中 `USE_LOCAL_MODEL=true`
  - 检查 `OLLAMA_BASE_URL=http://localhost:11434`
  - 验证 `OLLAMA_MODEL=qwen2.5:latest`（或你已安装的模型名）

- **验证模型是否已拉取：**
  ```bash
  ollama list
  # 如果模型不存在，拉取它
  ollama pull qwen2.5:latest
  ```

- **检查防火墙：**
  - 确保端口 11434 未被防火墙阻止

## 📁 项目结构

```
myra-website/
├── config/
│   └── database.js          # MongoDB 连接
├── middleware/
│   ├── auth.js              # 认证中间件
│   ├── errorHandler.js      # 错误处理
│   ├── notFound.js          # 404 处理
│   └── validation.js        # 输入验证
├── models/
│   ├── User.js              # 用户模型
│   ├── File.js              # 文件模型
│   ├── Analysis.js          # 分析模型
│   └── Newsletter.js        # 新闻订阅模型
├── routes/
│   ├── auth.js              # 认证路由
│   ├── users.js             # 用户管理路由
│   ├── files.js             # 文件上传/管理路由
│   ├── analysis.js          # 分析路由
│   ├── newsletter.js        # 新闻订阅路由
│   └── ai.js                # AI 路由（支持本地和云端）
├── utils/
│   ├── auth.js              # JWT 工具
│   ├── fileProcessor.js     # 文件处理工具
│   ├── aiProcessor.js       # AI 分析工具
│   ├── email.js             # 邮件工具
│   └── scheduler.js         # 后台任务
├── index.html               # 前端 HTML
├── script.js                # 前端 JavaScript
├── styles.css               # 前端 CSS
├── server.js                # 主服务器文件
├── package.json             # 依赖和脚本
├── auto-deploy.sh           # Ubuntu 自动部署脚本（首次部署）
├── start.sh                 # Ubuntu 快速启动/停止脚本（日常使用）
├── start-windows.bat        # Windows 启动脚本
├── env.example              # 环境变量模板
├── Dockerfile               # Docker 配置
├── docker-compose.yml       # Docker Compose 配置
└── README.md                # 本文件
```

## 🤝 贡献

1. Fork 仓库
2. 创建功能分支
3. 提交更改
4. 如果适用，添加测试
5. 提交 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 详见 LICENSE 文件

## 🔄 更新日志

应用包含以下功能：
- 自动文件清理（每日）
- 健康监控
- 错误跟踪和日志
- 性能监控
- 后台任务处理

---

**MyRA** - 应用 AI 实现透明可靠的研究洞察
