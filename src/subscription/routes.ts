import { FastifyInstance } from 'fastify';
import { verifyJWT } from '../auth/middleware';
import { stmts, getTodayUsageCount, getDailyLimit, getRemainingRequests } from '../db';

export async function subscriptionRoutes(app: FastifyInstance) {
  // GET /v1/subscription/status
  app.get('/status', { preHandler: verifyJWT }, async (request, reply) => {
    const { userId } = request.user!;
    const user = stmts.findUserById.get(userId) as any;
    if (!user) {
      return reply.code(404).send({ error: 'user_not_found' });
    }

    const usedToday = getTodayUsageCount(userId);
    const dailyLimit = getDailyLimit(user.is_pro);
    const remaining = Math.max(0, dailyLimit - usedToday);

    return reply.send({
      isPro: Boolean(user.is_pro),
      expiresAt: null, // 实际实现需要存储订阅过期时间
      dailyLimit,
      requestsUsedToday: usedToday,
      requestsRemaining: remaining,
    });
  });

  // POST /v1/subscription/verify
  app.post('/verify', { preHandler: verifyJWT }, async (request, reply) => {
    const body = request.body as any;
    if (!body?.receipt || typeof body.receipt !== 'string') {
      return reply.code(400).send({ error: 'validation_error', message: '缺少 receipt 字段' });
    }

    // TODO: 接入 Apple verifyReceipt 接口
    // 目前返回 mock 成功，并将用户标记为 Pro
    const { userId } = request.user!;
    stmts.updateIsPro.run(1, userId);

    return reply.send({ success: true, isPro: true, message: '订阅验证成功（mock）' });
  });
}
