#!/bin/bash

# MyRA Website 启动/停止/状态管理脚本
# 使用方法: ./start.sh [start|stop|restart|status|logs]

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 项目目录
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="/tmp/myra-server.log"
PID_FILE="/tmp/myra-server.pid"

# 函数：显示帮助信息
show_help() {
    echo -e "${BLUE}MyRA Website 管理脚本${NC}"
    echo ""
    echo "使用方法: ./start.sh [命令]"
    echo ""
    echo "可用命令:"
    echo "  start    - 启动服务器"
    echo "  stop     - 停止服务器"
    echo "  restart  - 重启服务器"
    echo "  status   - 查看服务器状态"
    echo "  logs     - 查看服务器日志"
    echo "  help     - 显示此帮助信息"
    echo ""
}

# 函数：检查环境
check_environment() {
    echo -e "${YELLOW}检查环境...${NC}"
    
    # 检查 Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js 未安装${NC}"
        exit 1
    fi
    
    # 检查 npm
    if ! command -v npm &> /dev/null; then
        echo -e "${RED}❌ npm 未安装${NC}"
        exit 1
    fi
    
    # 检查 .env 文件
    if [ ! -f "$PROJECT_DIR/.env" ]; then
        echo -e "${YELLOW}⚠️  .env 文件不存在，从 env.example 创建...${NC}"
        if [ -f "$PROJECT_DIR/env.example" ]; then
            cp "$PROJECT_DIR/env.example" "$PROJECT_DIR/.env"
            echo -e "${YELLOW}⚠️  请编辑 .env 文件配置必要的设置${NC}"
        else
            echo -e "${RED}❌ env.example 文件不存在${NC}"
            exit 1
        fi
    fi
    
    # 检查依赖
    if [ ! -d "$PROJECT_DIR/node_modules" ]; then
        echo -e "${YELLOW}⚠️  依赖未安装，正在安装...${NC}"
        cd "$PROJECT_DIR"
        npm install
    fi
    
    # 检查 MongoDB
    if ! pgrep -x mongod > /dev/null && ! systemctl is-active --quiet mongod 2>/dev/null; then
        echo -e "${YELLOW}⚠️  MongoDB 未运行${NC}"
        echo -e "${YELLOW}   尝试启动 MongoDB...${NC}"
        if systemctl start mongod 2>/dev/null; then
            echo -e "${GREEN}✅ MongoDB 已启动${NC}"
        else
            echo -e "${RED}❌ 无法启动 MongoDB，请手动启动${NC}"
            echo -e "${YELLOW}   运行: sudo systemctl start mongod${NC}"
            echo -e "${YELLOW}   或使用 Docker: docker run -d -p 27017:27017 mongo${NC}"
        fi
    fi
    
    # 检查端口
    if lsof -ti:3000 > /dev/null 2>&1; then
        echo -e "${YELLOW}⚠️  端口 3000 已被占用${NC}"
        return 1
    fi
    
    return 0
}

# 函数：启动服务器
start_server() {
    echo -e "${BLUE}🚀 启动 MyRA 服务器...${NC}"
    
    # 检查是否已在运行
    if is_running; then
        echo -e "${YELLOW}⚠️  服务器已在运行中${NC}"
        show_status
        return 0
    fi
    
    # 检查环境
    if ! check_environment; then
        echo -e "${RED}❌ 环境检查失败${NC}"
        exit 1
    fi
    
    # 创建必要目录
    mkdir -p "$PROJECT_DIR/uploads"
    mkdir -p "$PROJECT_DIR/logs"
    
    # 切换到项目目录
    cd "$PROJECT_DIR"
    
    # 启动服务器
    echo -e "${YELLOW}正在启动服务器...${NC}"
    nohup npm run dev > "$LOG_FILE" 2>&1 &
    SERVER_PID=$!
    echo $SERVER_PID > "$PID_FILE"
    
    # 等待服务器启动
    sleep 3
    
    # 检查是否启动成功
    if is_running; then
        echo -e "${GREEN}✅ 服务器启动成功！${NC}"
        echo ""
        show_access_info
    else
        echo -e "${RED}❌ 服务器启动失败${NC}"
        echo -e "${YELLOW}查看日志: tail -f $LOG_FILE${NC}"
        exit 1
    fi
}

# 函数：停止服务器
stop_server() {
    echo -e "${BLUE}🛑 停止 MyRA 服务器...${NC}"
    
    if ! is_running; then
        echo -e "${YELLOW}⚠️  服务器未运行${NC}"
        return 0
    fi
    
    # 查找并终止进程
    PIDS=$(pgrep -f "nodemon server.js|node.*server.js" || true)
    
    if [ -n "$PIDS" ]; then
        for PID in $PIDS; do
            echo -e "${YELLOW}终止进程 $PID...${NC}"
            kill $PID 2>/dev/null || true
        done
        
        # 等待进程结束
        sleep 2
        
        # 如果还在运行，强制终止
        REMAINING=$(pgrep -f "nodemon server.js|node.*server.js" || true)
        if [ -n "$REMAINING" ]; then
            for PID in $REMAINING; do
                echo -e "${YELLOW}强制终止进程 $PID...${NC}"
                kill -9 $PID 2>/dev/null || true
            done
        fi
        
        # 清理 PID 文件
        rm -f "$PID_FILE"
        
        echo -e "${GREEN}✅ 服务器已停止${NC}"
    else
        echo -e "${YELLOW}⚠️  未找到运行中的服务器进程${NC}"
    fi
}

# 函数：重启服务器
restart_server() {
    echo -e "${BLUE}🔄 重启 MyRA 服务器...${NC}"
    stop_server
    sleep 2
    start_server
}

# 函数：检查服务器是否运行
is_running() {
    pgrep -f "nodemon server.js|node.*server.js" > /dev/null 2>&1
}

# 函数：显示服务器状态
show_status() {
    echo -e "${BLUE}📊 服务器状态${NC}"
    echo "======================================"
    
    if is_running; then
        echo -e "${GREEN}✅ 服务器运行中${NC}"
        echo ""
        echo "进程信息:"
        ps aux | grep -E "node.*server.js|nodemon" | grep -v grep | head -2 | awk '{print "  PID: " $2 ", CPU: " $3 "%, MEM: " $4 "%"}'
        echo ""
        
        # 检查端口
        if lsof -ti:3000 > /dev/null 2>&1; then
            echo -e "${GREEN}✅ 端口 3000 正在监听${NC}"
        else
            echo -e "${RED}❌ 端口 3000 未监听${NC}"
        fi
        
        # 检查健康状态
        HEALTH=$(curl -s http://localhost:3000/api/health 2>/dev/null || echo "")
        if [ -n "$HEALTH" ]; then
            echo -e "${GREEN}✅ API 健康检查通过${NC}"
        else
            echo -e "${YELLOW}⚠️  API 健康检查失败${NC}"
        fi
        
        echo ""
        show_access_info
    else
        echo -e "${RED}❌ 服务器未运行${NC}"
        echo ""
        echo "启动服务器: ./start.sh start"
    fi
}

# 函数：显示访问信息
show_access_info() {
    LOCAL_IP=$(hostname -I | awk '{print $1}' 2>/dev/null || echo "未获取")
    
    echo -e "${BLUE}🌐 访问地址:${NC}"
    echo "  本地访问: http://localhost:3000"
    if [ "$LOCAL_IP" != "未获取" ]; then
        echo "  局域网访问: http://$LOCAL_IP:3000"
    fi
    echo "  API 健康检查: http://localhost:3000/api/health"
    echo ""
    echo -e "${BLUE}📝 日志文件:${NC}"
    echo "  $LOG_FILE"
    echo ""
    echo -e "${BLUE}💡 查看实时日志:${NC}"
    echo "  tail -f $LOG_FILE"
    echo "  或运行: ./start.sh logs"
}

# 函数：显示日志
show_logs() {
    if [ ! -f "$LOG_FILE" ]; then
        echo -e "${YELLOW}⚠️  日志文件不存在${NC}"
        return
    fi
    
    echo -e "${BLUE}📋 服务器日志 (最后 50 行)${NC}"
    echo "======================================"
    tail -50 "$LOG_FILE"
    echo ""
    echo -e "${YELLOW}💡 查看实时日志: tail -f $LOG_FILE${NC}"
}

# 主逻辑
case "${1:-help}" in
    start)
        start_server
        ;;
    stop)
        stop_server
        ;;
    restart)
        restart_server
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo -e "${RED}❌ 未知命令: $1${NC}"
        echo ""
        show_help
        exit 1
        ;;
esac

