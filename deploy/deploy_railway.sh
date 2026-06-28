#!/bin/bash
# LumiDesk Cloud — Railway 一键部署脚本
# 运行前确保已安装 Railway CLI: npm install -g @railway/cli

set -e
cd ~/development/LumiDeskCloud

echo "=== LumiDesk Cloud Railway 部署 ==="

# 1. 登录（会打开浏览器）
echo "步骤 1: 登录 Railway..."
railway login

# 2. 初始化项目（首次运行）
echo "步骤 2: 初始化 Railway 项目..."
railway init --name lumidesk-cloud

# 3. 设置环境变量（必须修改为真实值）
echo "步骤 3: 配置环境变量..."
railway variables set \
  JWT_SECRET="$(openssl rand -base64 64 | tr -d '\n')" \
  PORT=3001 \
  NODE_ENV=production \
  DATABASE_PATH=/data/lumidesk.db

echo ""
echo "⚠️  还需要手动设置 AI Provider Keys:"
echo "   railway variables set OPENAI_API_KEY=sk-..."
echo "   railway variables set ANTHROPIC_API_KEY=sk-ant-..."
echo "   railway variables set GEMINI_API_KEY=..."
echo "   railway variables set DEEPSEEK_API_KEY=..."
echo ""

# 4. 添加持久化存储卷（需要在 Railway Dashboard 手动操作）
echo "步骤 4: ⚠️  在 Railway Dashboard 添加 Volume："
echo "   https://railway.app → 项目 → Add Service → Volume"
echo "   Mount Path: /data"
echo "   按 Enter 继续..."
read

# 5. 部署
echo "步骤 5: 部署..."
railway up --detach

# 6. 获取域名
echo "步骤 6: 获取公网域名..."
railway domain

echo ""
echo "✅ 部署完成！"
echo "将上面的域名填入 LumiDesk 客户端 AppConstants.swift 的 cloudBaseURL"
