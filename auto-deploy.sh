#!/bin/bash

# MyRA Website 一键部署脚本
# 自动安装所有依赖和配置环境

set -e  # 遇到错误立即退出

echo "🚀 MyRA Website 一键部署开始..."
echo "======================================"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查是否为root用户
if [ "$EUID" -eq 0 ]; then
    echo -e "${RED}❌ 请不要使用root用户运行此脚本${NC}"
    exit 1
fi

# 检查操作系统
OS="unknown"
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    if [ -f /etc/debian_version ]; then
        OS="debian"
    elif [ -f /etc/redhat-release ]; then
        OS="redhat"
    else
        OS="linux"
    fi
elif [[ "$OSTYPE" == "darwin"* ]]; then
    OS="macos"
fi

echo -e "${GREEN}🖥️  检测到操作系统: $OS${NC}"

# 函数：检查命令是否存在
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# 函数：安装Node.js
install_nodejs() {
    echo -e "${YELLOW}📦 安装Node.js...${NC}"
    if [ "$OS" == "debian" ] || [ "$OS" == "linux" ]; then
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs
    elif [ "$OS" == "macos" ]; then
        if command_exists brew; then
            brew install node
        else
            echo -e "${RED}请先安装Homebrew: /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\"${NC}"
            exit 1
        fi
    fi
}

# 函数：安装MongoDB
install_mongodb() {
    echo -e "${YELLOW}📦 安装MongoDB...${NC}"
    if [ "$OS" == "debian" ] || [ "$OS" == "linux" ]; then
        # 检查是否已安装Docker
        if command_exists docker; then
            echo -e "${GREEN}🐳 尝试使用Docker安装MongoDB...${NC}"
            if ! docker ps -a | grep -q mongodb; then
                # 尝试拉取镜像，如果失败则回退到原生安装
                echo -e "${YELLOW}📥 正在拉取MongoDB镜像（如果网络较慢可能需要等待）...${NC}"
                if timeout 60 docker pull mongo:latest 2>/dev/null; then
                    docker run -d --name mongodb -p 27017:27017 mongo:latest
                    echo -e "${GREEN}✅ MongoDB已通过Docker启动${NC}"
                    return 0
                else
                    echo -e "${YELLOW}⚠️  Docker拉取镜像失败（可能是网络问题），回退到原生安装...${NC}"
                    # 继续执行原生安装
                fi
            else
                docker start mongodb
                echo -e "${GREEN}✅ MongoDB容器已启动${NC}"
                return 0
            fi
        fi
        
        # 原生MongoDB安装
        echo -e "${YELLOW}📦 安装MongoDB Community Edition...${NC}"
        
        # 检查是否已添加MongoDB仓库
        if [ ! -f /etc/apt/sources.list.d/mongodb-org-*.list ]; then
            echo -e "${YELLOW}📥 添加MongoDB官方仓库...${NC}"
            
            # 安装必要的工具
            sudo apt-get update
            sudo apt-get install -y wget curl gnupg ca-certificates || true
            
            # 添加MongoDB GPG密钥（使用新方法，兼容不同Ubuntu版本）
            if command_exists wget; then
                wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg 2>/dev/null || \
                wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add - 2>/dev/null || {
                    echo -e "${YELLOW}⚠️  添加MongoDB密钥遇到问题，尝试备用方法...${NC}"
                    curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg 2>/dev/null || true
                }
            fi
            
            # 检测Ubuntu版本并添加对应的仓库
            UBUNTU_VERSION=$(lsb_release -cs 2>/dev/null || echo "focal")
            if [ -f /usr/share/keyrings/mongodb-server-7.0.gpg ]; then
                # 使用新方法（Ubuntu 20.04+）
                echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu ${UBUNTU_VERSION}/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
            else
                # 使用旧方法
                echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu ${UBUNTU_VERSION}/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
            fi
            
            sudo apt-get update
        fi
        
        # 安装MongoDB
        if sudo apt-get install -y mongodb-org 2>/dev/null; then
            sudo systemctl start mongod 2>/dev/null || sudo systemctl start mongodb 2>/dev/null || true
            sudo systemctl enable mongod 2>/dev/null || sudo systemctl enable mongodb 2>/dev/null || true
            echo -e "${GREEN}✅ MongoDB已安装并启动${NC}"
        else
            echo -e "${YELLOW}⚠️  MongoDB官方仓库安装失败，尝试使用Docker或提供手动安装指南...${NC}"
            if command_exists docker; then
                echo -e "${YELLOW}💡 建议：使用Docker运行MongoDB（需要配置镜像源）${NC}"
                echo -e "${YELLOW}   或手动安装：https://www.mongodb.com/docs/manual/installation/${NC}"
            else
                echo -e "${RED}❌ MongoDB安装失败${NC}"
                echo -e "${YELLOW}💡 建议方案：${NC}"
                echo -e "${YELLOW}   1. 手动安装MongoDB: https://www.mongodb.com/docs/manual/installation/${NC}"
                echo -e "${YELLOW}   2. 或安装Docker后使用: docker run -d --name mongodb -p 27017:27017 mongo:latest${NC}"
                echo -e "${YELLOW}   3. 或使用MongoDB Atlas云服务${NC}"
                return 1
            fi
        fi
    elif [ "$OS" == "macos" ]; then
        if command_exists brew; then
            brew tap mongodb/brew
            brew install mongodb-community
            brew services start mongodb-community
            echo -e "${GREEN}✅ MongoDB已安装并启动${NC}"
        else
            echo -e "${RED}请先安装Homebrew${NC}"
            exit 1
        fi
    fi
}

# 函数：安装Ollama
install_ollama() {
    echo -e "${YELLOW}📦 安装Ollama...${NC}"
    if [ "$OS" == "debian" ] || [ "$OS" == "linux" ]; then
        if ! command_exists ollama; then
            curl -fsSL https://ollama.com/install.sh | sh
            echo -e "${GREEN}✅ Ollama已安装${NC}"
        else
            echo -e "${GREEN}✅ Ollama已安装${NC}"
        fi
    elif [ "$OS" == "macos" ]; then
        if ! command_exists ollama; then
            if command_exists brew; then
                brew install ollama
            else
                echo -e "${YELLOW}请访问 https://ollama.com/download 下载安装Ollama${NC}"
            fi
        else
            echo -e "${GREEN}✅ Ollama已安装${NC}"
        fi
    fi
    
    # 启动Ollama服务
    if ! pgrep -x "ollama" > /dev/null; then
        echo -e "${YELLOW}🚀 启动Ollama服务...${NC}"
        ollama serve > /dev/null 2>&1 &
        sleep 3
        echo -e "${GREEN}✅ Ollama服务已启动${NC}"
    fi
}

# 函数：下载qwen2.5模型
download_qwen_model() {
    echo -e "${YELLOW}📥 检查qwen2.5模型...${NC}"
    if ollama list | grep -q "qwen2.5"; then
        echo -e "${GREEN}✅ qwen2.5模型已存在${NC}"
    else
        echo -e "${YELLOW}📥 下载qwen2.5模型（这可能需要几分钟，请耐心等待）...${NC}"
        ollama pull qwen2.5:latest
        echo -e "${GREEN}✅ qwen2.5模型已下载${NC}"
    fi
}

# 函数：安装系统依赖
install_system_dependencies() {
    echo -e "${YELLOW}📦 安装系统依赖...${NC}"
    if [ "$OS" == "debian" ] || [ "$OS" == "linux" ]; then
        sudo apt-get update
        sudo apt-get install -y \
            curl \
            wget \
            git \
            build-essential \
            python3 \
            lsof \
            || true
    elif [ "$OS" == "macos" ]; then
        if command_exists brew; then
            brew install curl wget git || true
        fi
    fi
}

# 主安装流程
echo -e "${GREEN}📋 开始安装和配置...${NC}"

# 1. 安装系统依赖
install_system_dependencies

# 2. 检查并安装Node.js
if ! command_exists node; then
    install_nodejs
else
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✅ Node.js 已安装: $NODE_VERSION${NC}"
fi

# 检查Node.js版本
NODE_MAJOR=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_MAJOR" -lt 18 ]; then
    echo -e "${YELLOW}⚠️  Node.js版本过低，正在升级...${NC}"
    install_nodejs
fi

# 3. 检查并安装npm
if ! command_exists npm; then
    echo -e "${YELLOW}📦 安装npm...${NC}"
    if [ "$OS" == "debian" ] || [ "$OS" == "linux" ]; then
        sudo apt-get install -y npm
    fi
else
    echo -e "${GREEN}✅ npm 已安装: $(npm --version)${NC}"
fi

# 4. 检查并安装MongoDB
if ! command_exists mongod && ! docker ps -a | grep -q mongodb; then
    read -p "是否安装MongoDB? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        if ! install_mongodb; then
            echo -e "${YELLOW}⚠️  MongoDB安装遇到问题，但可以继续部署${NC}"
            echo -e "${YELLOW}提示：您可以稍后手动安装MongoDB或配置MongoDB连接${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  跳过MongoDB安装，请确保MongoDB已运行${NC}"
    fi
else
    echo -e "${GREEN}✅ MongoDB 已安装或Docker容器存在${NC}"
fi

# 5. 检查并安装Ollama
if ! command_exists ollama; then
    read -p "是否安装Ollama（用于本地AI模型）? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        install_ollama
    else
        echo -e "${YELLOW}⚠️  跳过Ollama安装，将使用云端模型${NC}"
    fi
else
    echo -e "${GREEN}✅ Ollama 已安装${NC}"
    install_ollama  # 确保服务运行
fi

# 6. 下载qwen2.5模型（如果Ollama已安装）
if command_exists ollama; then
    download_qwen_model
fi

# 7. 进入项目目录
cd "$(dirname "$0")"

# 8. 配置 npm 镜像源（加速下载）
echo -e "${YELLOW}⚙️  配置 npm 镜像源（加速下载）...${NC}"
if ! npm config get registry | grep -q "taobao\|npmmirror"; then
    npm config set registry https://registry.npmmirror.com
    echo -e "${GREEN}✅ 已配置 npm 使用国内镜像源${NC}"
fi

# 配置 sharp 镜像源（解决 sharp 下载问题）
if [ -z "$(npm config get sharp_binary_host)" ]; then
    npm config set sharp_binary_host "https://npmmirror.com/mirrors/sharp"
    npm config set sharp_libvips_binary_host "https://npmmirror.com/mirrors/sharp-libvips"
    echo -e "${GREEN}✅ 已配置 sharp 镜像源${NC}"
fi

# 9. 安装项目依赖（包括开发依赖）
echo -e "${YELLOW}📦 安装项目依赖（这可能需要几分钟）...${NC}"
if npm install --registry=https://registry.npmmirror.com; then
    echo -e "${GREEN}✅ 项目依赖安装完成${NC}"
else
    echo -e "${YELLOW}⚠️  部分依赖安装失败，尝试清理后重新安装...${NC}"
    rm -rf node_modules package-lock.json
    npm cache clean --force
    npm install --registry=https://registry.npmmirror.com --legacy-peer-deps || {
        echo -e "${YELLOW}⚠️  依赖安装遇到问题，尝试安装开发依赖...${NC}"
        npm install --save-dev nodemon --registry=https://registry.npmmirror.com || true
    }
fi

# 检查 nodemon 是否安装
if [ ! -f "node_modules/.bin/nodemon" ] && [ ! -f "node_modules/nodemon/bin/nodemon.js" ]; then
    echo -e "${YELLOW}⚠️  nodemon 未找到，正在安装...${NC}"
    npm install --save-dev nodemon --registry=https://registry.npmmirror.com || {
        echo -e "${YELLOW}⚠️  nodemon 安装失败，将使用 node 直接启动${NC}"
        # 修改 package.json 中的 dev 脚本
        sed -i 's/"dev": "nodemon server.js"/"dev": "node server.js"/' package.json 2>/dev/null || true
    }
fi

# 9. 配置环境变量
echo -e "${YELLOW}⚙️  配置环境变量...${NC}"
if [ ! -f .env ]; then
    cp env.example .env
    echo -e "${GREEN}✅ 已创建.env文件${NC}"
fi

# 更新.env文件，添加本地模型配置
if ! grep -q "USE_LOCAL_MODEL" .env; then
    echo "" >> .env
    echo "# Local Model Configuration (Ollama)" >> .env
    echo "USE_LOCAL_MODEL=true" >> .env
    echo "OLLAMA_BASE_URL=http://localhost:11434" >> .env
    echo "OLLAMA_MODEL=qwen2.5:latest" >> .env
    echo -e "${GREEN}✅ 已添加本地模型配置${NC}"
fi

# 检查并更新模型名称
if command_exists ollama; then
    if ollama list | grep -q "qwen2.5"; then
        ACTUAL_MODEL=$(ollama list | grep "qwen2.5" | head -1 | awk '{print $1}')
        if [ ! -z "$ACTUAL_MODEL" ]; then
            sed -i "s/OLLAMA_MODEL=.*/OLLAMA_MODEL=$ACTUAL_MODEL/" .env
            echo -e "${GREEN}✅ 已更新模型名称为: $ACTUAL_MODEL${NC}"
        fi
    fi
fi

# 10. 创建必要目录
echo -e "${YELLOW}📁 创建必要目录...${NC}"
mkdir -p uploads logs
chmod 755 uploads logs 2>/dev/null || true
echo -e "${GREEN}✅ 目录已创建${NC}"

# 11. 检查端口占用
echo -e "${YELLOW}🔍 检查端口占用...${NC}"
if command_exists lsof; then
    if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo -e "${YELLOW}⚠️  端口3000已被占用${NC}"
        read -p "是否终止占用进程? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            lsof -ti:3000 | xargs kill -9 2>/dev/null
            echo -e "${GREEN}✅ 已终止占用进程${NC}"
        fi
    fi
fi

# 12. 验证配置
echo -e "${YELLOW}🔍 验证配置...${NC}"

# 检查Node.js
if command_exists node; then
    echo -e "${GREEN}✅ Node.js: $(node --version)${NC}"
else
    echo -e "${RED}❌ Node.js 未安装${NC}"
fi

# 检查npm
if command_exists npm; then
    echo -e "${GREEN}✅ npm: $(npm --version)${NC}"
else
    echo -e "${RED}❌ npm 未安装${NC}"
fi

# 检查MongoDB
if command_exists mongod; then
    if pgrep -x "mongod" > /dev/null || docker ps | grep -q mongodb; then
        echo -e "${GREEN}✅ MongoDB: 运行中${NC}"
    else
        echo -e "${YELLOW}⚠️  MongoDB: 已安装但未运行${NC}"
    fi
else
    if docker ps | grep -q mongodb; then
        echo -e "${GREEN}✅ MongoDB: Docker容器运行中${NC}"
    else
        echo -e "${YELLOW}⚠️  MongoDB: 未检测到${NC}"
    fi
fi

# 检查Ollama
if command_exists ollama; then
    if pgrep -x "ollama" > /dev/null; then
        echo -e "${GREEN}✅ Ollama: 运行中${NC}"
        if ollama list | grep -q "qwen2.5"; then
            MODEL_NAME=$(ollama list | grep "qwen2.5" | head -1 | awk '{print $1}')
            echo -e "${GREEN}✅ 模型: $MODEL_NAME 已下载${NC}"
        else
            echo -e "${YELLOW}⚠️  qwen2.5模型未下载${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  Ollama: 已安装但未运行${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  Ollama: 未安装（将使用云端模型）${NC}"
fi

# 13. 显示访问信息
echo ""
echo -e "${GREEN}======================================"
echo "✅ 部署完成！"
echo "======================================${NC}"
echo ""

# 获取本机IP
if [ "$OS" == "linux" ] || [ "$OS" == "debian" ]; then
    LOCAL_IP=$(hostname -I | awk '{print $1}')
    if [ -z "$LOCAL_IP" ]; then
        LOCAL_IP=$(ip route get 1.1.1.1 2>/dev/null | awk '{print $7}' | head -1)
    fi
elif [ "$OS" == "macos" ]; then
    LOCAL_IP=$(ipconfig getifaddr en0)
fi

if [ -z "$LOCAL_IP" ]; then
    LOCAL_IP="未检测到"
fi

echo -e "${GREEN}📱 访问地址:${NC}"
echo "   本机访问: http://localhost:3000"
if [ "$LOCAL_IP" != "未检测到" ]; then
    echo "   局域网访问: http://$LOCAL_IP:3000"
fi
echo ""
echo -e "${GREEN}🔗 测试页面:${NC}"
echo "   AI测试: http://localhost:3000/test-ai"
echo ""
echo -e "${GREEN}📊 管理命令:${NC}"
echo "   启动应用: npm run dev"
echo "   查看日志: tail -f logs/app.log"
echo "   停止应用: Ctrl+C"
echo ""

# 14. 检查启动命令
if [ -f "node_modules/.bin/nodemon" ] || [ -f "node_modules/nodemon/bin/nodemon.js" ]; then
    START_CMD="npm run dev"
else
    echo -e "${YELLOW}⚠️  nodemon 未安装，将使用 node 直接启动${NC}"
    START_CMD="npm start"
fi

# 15. 询问是否立即启动
read -p "是否立即启动应用? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${GREEN}🚀 启动应用...${NC}"
    echo ""
    $START_CMD
else
    echo -e "${GREEN}✅ 配置完成！运行 '$START_CMD' 启动应用${NC}"
fi
