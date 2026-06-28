# LumiDesk Cloud 部署指南

## 方案 A：Railway（推荐，最简单）

Railway 支持原生 Node.js，`node:sqlite` 完全兼容，5分钟部署。

### 步骤
1. 安装 Railway CLI: `npm install -g @railway/cli`
2. 登录: `railway login`
3. 初始化: `cd ~/development/LumiDeskCloud && railway init`
4. 设置环境变量:
   ```
   railway variables set JWT_SECRET=<random-256bit>
   railway variables set OPENAI_API_KEY=sk-...
   railway variables set ANTHROPIC_API_KEY=sk-ant-...
   railway variables set GEMINI_API_KEY=...
   railway variables set DEEPSEEK_API_KEY=...
   railway variables set DATABASE_PATH=/data/lumidesk.db
   ```
5. 添加持久化存储卷（Railway Dashboard → Add Volume → mount /data）
6. 部署: `railway up`
7. 获取域名: `railway domain` → 填入 AppConstants.cloudBaseURL

费用：免费套餐 $5/月额度，够初期使用。

---

## 方案 B：Fly.io

```bash
brew install flyctl
flyctl auth login
cd ~/development/LumiDeskCloud
flyctl launch --name lumidesk-api
flyctl volumes create lumidesk_data --size 1
flyctl secrets set JWT_SECRET=xxx OPENAI_API_KEY=xxx ...
flyctl deploy
```

---

## 方案 C：本地测试（ngrok 临时公网）

```bash
# 启动后端
cd ~/development/LumiDeskCloud
npx tsx src/index.ts &

# ngrok 暴露（需安装 ngrok）
ngrok http 3001
# 将 ngrok URL 填入 AppConstants.cloudBaseURL
```

---

## 生产前必须做的事

1. 修改 JWT_SECRET 为随机长字符串（至少 64 位）
2. 设置 HTTPS（Railway/Fly.io 自动处理）
3. 配置至少一个 AI Provider Key
4. 更新 AppConstants.cloudBaseURL 为真实域名
5. Apple Sign In：在 developer.apple.com 开启 Sign in with Apple，配置 Service ID

## 数据库备份

SQLite 文件在 /data/lumidesk.db，定期用 Railway/Fly.io 的卷快照备份。
