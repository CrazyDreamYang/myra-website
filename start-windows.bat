@echo off
REM MyRA Website Windows 部署脚本

echo 🚀 MyRA Website Windows 部署开始...
echo ======================================

REM 检查Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js 未安装
    echo    请访问 https://nodejs.org/ 下载安装
    pause
    exit /b 1
)

echo ✅ Node.js 已安装
node --version

REM 检查MongoDB
mongod --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  MongoDB 未安装
    echo    请访问 https://www.mongodb.com/try/download/community 下载安装
    echo    或使用Docker: docker run -d -p 27017:27017 mongo
    echo.
    set /p continue="是否继续启动? (y/n): "
    if /i not "%continue%"=="y" exit /b 1
)

REM 检查环境变量文件
if not exist .env (
    echo 📝 创建环境变量文件...
    copy env.example .env
    echo ⚠️  请编辑 .env 文件配置必要的设置
)

REM 安装依赖
echo 📦 安装项目依赖...
call npm install

REM 创建目录
echo 📁 创建必要目录...
if not exist uploads mkdir uploads
if not exist logs mkdir logs

REM 获取本机IP地址
echo 🌐 获取网络信息...
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    set ip=%%a
    goto :found_ip
)
:found_ip
set ip=%ip: =%
echo 🏠 本机IP地址: %ip%

REM 检查端口是否被占用
netstat -an | findstr :3000 >nul
if %errorlevel% equ 0 (
    echo ⚠️  端口3000已被占用
    echo    正在运行的进程:
    netstat -ano | findstr :3000
    echo.
    set /p kill_process="是否终止占用进程并继续? (y/n): "
    if /i "%kill_process%"=="y" (
        for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
            taskkill /PID %%a /F >nul 2>&1
        )
        echo ✅ 已终止占用进程
    ) else (
        echo ❌ 请手动处理端口占用问题
        pause
        exit /b 1
    )
)

REM 启动MongoDB (如果未运行)
tasklist | findstr mongod.exe >nul
if %errorlevel% neq 0 (
    echo 🚀 启动MongoDB...
    start "MongoDB" mongod --dbpath data/db
    timeout /t 3 >nul
)

REM 显示访问信息
echo.
echo 🚀 启动MyRA应用...
echo ======================================
echo 📱 访问地址:
echo    本机访问: http://localhost:3000
echo    局域网访问: http://%ip%:3000
echo.
echo 🔗 API端点:
echo    健康检查: http://localhost:3000/api/health
echo    API文档: http://localhost:3000/api
echo.
echo 📊 管理命令:
echo    查看日志: type logs\app.log
echo    停止应用: Ctrl+C
echo.

REM 提供内网穿透选项
echo 🌍 外网访问选项:
echo    1. ngrok: ngrok http 3000
echo    2. frp: 配置frp客户端
echo    3. cpolar: cpolar http 3000
echo.

REM 启动应用
echo ⏳ 正在启动应用...
echo    按 Ctrl+C 停止应用
echo.

REM 启动开发服务器
call npm run dev

pause
