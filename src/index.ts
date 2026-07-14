import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { db } from './db';
import { authRoutes } from './auth/routes';
import { userRoutes } from './user/routes';
import { chatRoutes } from './chat/routes';
import { subscriptionRoutes } from './subscription/routes';
import { jwtSecret } from './auth/security';
import { legalRoutes } from './legal/pages';

async function main() {
  jwtSecret(); // Fail closed before binding a production port.
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport:
        process.env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
  });

  // ── 插件 ──────────────────────────────────────────────────────────────────────

  await app.register(cors, {
    origin: process.env.CORS_ORIGINS?.split(',').map((value) => value.trim()).filter(Boolean) || false,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  app.addHook('onSend', async (_request, reply) => {
    reply
      .header('Content-Security-Policy', "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'unsafe-inline'")
      .header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
      .header('X-Content-Type-Options', 'nosniff')
      .header('X-Frame-Options', 'DENY')
      .header('Referrer-Policy', 'no-referrer')
      .header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  });

  // ── 健康检查 ──────────────────────────────────────────────────────────────────

  app.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  await app.register(legalRoutes);

  // ── API 路由（v1） ─────────────────────────────────────────────────────────────

  await app.register(authRoutes, { prefix: '/v1/auth' });
  await app.register(userRoutes, { prefix: '/v1/user' });
  await app.register(chatRoutes, { prefix: '/v1/chat' });
  await app.register(subscriptionRoutes, { prefix: '/v1/subscription' });

  // ── 全局错误处理 ──────────────────────────────────────────────────────────────

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    const statusCode = error instanceof Error && 'statusCode' in error
      ? Number((error as Error & { statusCode?: number }).statusCode) || 500
      : 500;
    const isServerError = statusCode >= 500;
    reply.code(statusCode).send({
      error: isServerError ? 'internal_server_error' : 'request_error',
      message: isServerError || !(error instanceof Error) ? 'Unexpected server error' : error.message,
    });
  });

  // ── 启动服务 ──────────────────────────────────────────────────────────────────

  const port = parseInt(process.env.PORT || '3001', 10);
  const host = process.env.HOST || '0.0.0.0';

  await app.listen({ port, host });
  app.log.info(`LumiDesk Cloud 已启动 → http://${host}:${port}`);

  // 优雅关闭
  const shutdown = () => {
    app.close().then(() => {
      db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('启动失败:', err);
  db.close();
  process.exit(1);
});
