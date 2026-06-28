# LumiDesk Cloud

LumiDesk AI macOS app 的后端 API 服务。

## 技术栈

- **Node.js + Fastify v4** - 高性能 HTTP 框架
- **TypeScript** - 类型安全
- **SQLite (better-sqlite3)** - 本地数据库，存储用户与使用量数据
- **JWT** - 身份认证
- **bcrypt** - 密码哈希
- **Zod** - 请求参数校验

## 快速开始

```bash
# 安装依赖
npm install

# 复制环境变量
cp .env.example .env
# 编辑 .env，填入各 AI 提供商的 API Key

# 开发模式（热重载）
npm run dev

# 生产构建
npm run build
npm start
```

## API 路由

| 方法   | 路径                        | 说明                  | 鉴权 |
|--------|-----------------------------|-----------------------|------|
| POST   | /v1/auth/register           | 注册                  | 否   |
| POST   | /v1/auth/login              | 登录                  | 否   |
| POST   | /v1/auth/apple              | Apple Sign In         | 否   |
| GET    | /v1/user/me                 | 当前用户信息          | 是   |
| POST   | /v1/user/logout             | 登出                  | 是   |
| POST   | /v1/chat                    | AI 对话代理           | 是   |
| GET    | /v1/subscription/status     | 订阅状态              | 是   |
| POST   | /v1/subscription/verify     | 验证 App Store 收据   | 是   |
| GET    | /health                     | 健康检查              | 否   |

## 每日配额

- 免费用户：10 次/天
- Pro 用户：200 次/天

## 支持的 AI 提供商

- `openai` - GPT-4o-mini / GPT-4o（含图片）
- `claude` - Claude Haiku 3.5
- `gemini` - Gemini 1.5 Flash
- `deepseek` - DeepSeek Chat
