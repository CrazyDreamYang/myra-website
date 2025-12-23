# Git 推送到 GitHub 指南

## ⚠️ 重要安全提示

在推送之前，请确保：
1. ✅ `.env` 文件已从 Git 中移除（包含敏感信息）
2. ✅ `node_modules/` 已从 Git 中移除（太大且可重新安装）
3. ✅ `.gitignore` 已创建并配置正确

## 📋 推送步骤

### 1. 检查当前状态

```bash
# 查看 Git 状态
git status

# 查看已暂存的文件
git status --short
```

### 2. 添加 .gitignore（如果还没有）

```bash
# 如果 .gitignore 还未提交
git add .gitignore
git commit -m "Add .gitignore file"
```

### 3. 移除敏感文件（如果已提交）

如果 `.env` 或 `node_modules` 已经被提交，需要从 Git 中移除（但保留本地文件）：

```bash
# 从 Git 中移除 .env（保留本地文件）
git rm --cached .env

# 从 Git 中移除 node_modules（保留本地文件）
git rm -r --cached node_modules/

# 提交这些更改
git commit -m "Remove sensitive files from Git"
```

### 4. 添加所有文件

```bash
# 添加所有文件（.gitignore 会排除敏感文件）
git add .

# 查看将要提交的文件
git status
```

### 5. 提交更改

```bash
# 提交更改
git commit -m "Initial commit: MyRA Website full-stack application"

# 或者更详细的提交信息
git commit -m "Initial commit: MyRA Website

- Full-stack application with Node.js/Express backend
- MongoDB database integration
- AI analysis with Ollama/OpenAI support
- User authentication and file upload
- Responsive frontend design
- Complete API documentation"
```

### 6. 在 GitHub 上创建仓库

1. 登录 GitHub
2. 点击右上角的 "+" 按钮
3. 选择 "New repository"
4. 填写仓库信息：
   - **Repository name**: `myra-website`（或你喜欢的名字）
   - **Description**: `MyRA - AI-powered research analysis platform`
   - **Visibility**: 选择 Public 或 Private
   - **不要**勾选 "Initialize this repository with a README"（因为本地已有）
5. 点击 "Create repository"

### 7. 添加远程仓库并推送

GitHub 会显示推送命令，通常有两种方式：

#### 方式一：HTTPS（推荐，简单）

```bash
# 添加远程仓库（替换 YOUR_USERNAME 为你的 GitHub 用户名）
git remote add origin https://github.com/YOUR_USERNAME/myra-website.git

# 如果远程仓库已存在，先移除再添加
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/myra-website.git

# 查看远程仓库
git remote -v

# 推送代码（首次推送）
git push -u origin master
# 或者如果你的默认分支是 main
git push -u origin main
```

#### 方式二：SSH（需要配置 SSH 密钥）

```bash
# 添加远程仓库（替换 YOUR_USERNAME 为你的 GitHub 用户名）
git remote add origin git@github.com:YOUR_USERNAME/myra-website.git

# 推送代码
git push -u origin master
```

### 8. 验证推送

1. 在浏览器中访问你的 GitHub 仓库
2. 确认所有文件都已上传
3. 确认 `.env` 和 `node_modules` **不在**仓库中

## 🔐 安全建议

### 如果 .env 已经被推送到 GitHub

如果 `.env` 文件已经包含敏感信息并被推送，需要：

1. **立即更改所有敏感信息**：
   - 更改 JWT_SECRET
   - 更改数据库密码
   - 更改 API 密钥
   - 更改邮箱密码

2. **从 Git 历史中移除**（如果包含敏感信息）：
   ```bash
   # 使用 git filter-branch 或 BFG Repo-Cleaner
   # 注意：这会重写 Git 历史，需要强制推送
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all
   
   # 强制推送（危险操作，请谨慎）
   git push origin --force --all
   ```

3. **或者删除仓库并重新创建**（如果仓库是新的）

### 保护敏感信息

- ✅ 永远不要提交 `.env` 文件
- ✅ 使用 `env.example` 作为模板
- ✅ 在 README 中说明如何配置环境变量
- ✅ 使用 GitHub Secrets 存储 CI/CD 中的敏感信息

## 📝 后续推送

推送完成后，后续的更改推送：

```bash
# 1. 查看更改
git status

# 2. 添加更改
git add .

# 3. 提交更改
git commit -m "描述你的更改"

# 4. 推送到 GitHub
git push
```

## 🌿 分支管理建议

```bash
# 创建开发分支
git checkout -b develop

# 创建功能分支
git checkout -b feature/new-feature

# 切换回主分支
git checkout master

# 合并分支
git merge develop
```

## 📋 推荐的 .gitignore 内容

确保 `.gitignore` 包含：
- `node_modules/`
- `.env`
- `logs/`
- `uploads/`
- `*.log`
- IDE 配置文件
- 操作系统文件

## 🆘 常见问题

### 推送被拒绝

```bash
# 如果远程仓库有 README 等文件，需要先拉取
git pull origin master --allow-unrelated-histories

# 解决冲突后再次推送
git push -u origin master
```

### 认证失败

```bash
# 使用个人访问令牌（Personal Access Token）
# GitHub Settings > Developer settings > Personal access tokens
# 创建 token 后，使用 token 作为密码

# 或者配置 SSH 密钥
ssh-keygen -t ed25519 -C "your_email@example.com"
# 然后将公钥添加到 GitHub Settings > SSH and GPG keys
```

### 大文件问题

如果文件太大，考虑：
- 使用 Git LFS（Large File Storage）
- 将大文件移到外部存储
- 使用 `.gitignore` 排除大文件

---

**提示**：首次推送后，记得在 GitHub 仓库设置中添加仓库描述、标签和 README 徽章（如果有）。

