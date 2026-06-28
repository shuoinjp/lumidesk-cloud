import { FastifyInstance } from 'fastify';
import { verifyJWT } from '../auth/middleware';
import { stmts, getTodayUsageCount, getDailyLimit, getRemainingRequests } from '../db';

export async function userRoutes(app: FastifyInstance) {
  // GET /v1/user/me
  app.get('/me', { preHandler: verifyJWT }, async (request, reply) => {
    const { userId } = request.user!;
    const user = stmts.findUserById.get(userId) as any;
    if (!user) {
      return reply.code(404).send({ error: 'user_not_found' });
    }

    const usedToday = getTodayUsageCount(userId);
    const dailyLimit = getDailyLimit(user.is_pro);
    const remaining = Math.max(0, dailyLimit - usedToday);

    return reply.send({
      id: user.id,
      email: user.email,
      isPro: Boolean(user.is_pro),
      requestsUsedToday: usedToday,
      requestsRemaining: remaining,
      dailyLimit,
    });
  });

  // POST /v1/user/logout
  app.post('/logout', { preHandler: verifyJWT }, async (request, reply) => {
    // JWT 是无状态的，登出只需客户端删除 token
    // 如果有需要可以把 token hash 加入黑名单，这里做简单返回
    return reply.send({ success: true, message: '已登出' });
  });
}
