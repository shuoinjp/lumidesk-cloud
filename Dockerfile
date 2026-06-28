FROM node:22-slim

WORKDIR /app

# 安装依赖
COPY package*.json ./
RUN npm ci --only=production

# 复制源码（直接用 tsx 运行，无需 tsc 编译）
COPY src ./src
COPY tsconfig.json ./

# 安装 tsx
RUN npm install -g tsx

# 数据目录
RUN mkdir -p /data

EXPOSE 3001

ENV DATABASE_PATH=/data/lumidesk.db
ENV PORT=3001

CMD ["tsx", "src/index.ts"]
