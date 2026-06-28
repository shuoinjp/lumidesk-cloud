import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { verifyJWT } from '../auth/middleware';
import { stmts, getTodayUsageCount, getDailyLimit, getRemainingRequests } from '../db';
import { callOpenAI } from '../providers/openai';
import { callClaude } from '../providers/claude';
import { callGemini } from '../providers/gemini';
import { callDeepSeek } from '../providers/deepseek';

const ChatSchema = z.object({
  prompt: z.string().min(1, 'prompt 不能为空'),
  image_base64: z.string().optional(),
  provider: z.enum(['openai', 'claude', 'gemini', 'deepseek']).default('openai'),
});

type Provider = 'openai' | 'claude' | 'gemini' | 'deepseek';

async function dispatchToProvider(
  provider: Provider,
  prompt: string,
  imageBase64?: string
): Promise<string> {
  switch (provider) {
    case 'openai':
      return callOpenAI(prompt, imageBase64);
    case 'claude':
      return callClaude(prompt, imageBase64);
    case 'gemini':
      return callGemini(prompt, imageBase64);
    case 'deepseek':
      return callDeepSeek(prompt, imageBase64);
    default:
      throw new Error(`未知提供商: ${provider}`);
  }
}

export async function chatRoutes(app: FastifyInstance) {
  // POST /v1/chat
  app.post('/', { preHandler: verifyJWT }, async (request, reply) => {
    const parsed = ChatSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'validation_error', details: parsed.error.errors });
    }

    const { prompt, image_base64, provider } = parsed.data;
    const { userId } = request.user!;

    // 查用户信息
    const user = stmts.findUserById.get(userId) as any;
    if (!user) {
      return reply.code(404).send({ error: 'user_not_found' });
    }

    // 检查配额
    const usedToday = getTodayUsageCount(userId);
    const dailyLimit = getDailyLimit(user.is_pro);

    if (usedToday >= dailyLimit) {
      return reply.code(429).send({
        error: 'quota_exceeded',
        message: `每日请求上限 ${dailyLimit} 次已用完`,
        requestsRemaining: 0,
      });
    }

    // 调用 AI 提供商
    let text: string;
    try {
      text = await dispatchToProvider(provider, prompt, image_base64);
    } catch (err: any) {
      app.log.error(err, '调用 AI 提供商失败');
      return reply.code(502).send({
        error: 'provider_error',
        message: err?.message || 'AI 服务调用失败',
      });
    }

    // 增加使用计数
    stmts.upsertUsage.run(userId);

    const newUsed = usedToday + 1;
    const remaining = Math.max(0, dailyLimit - newUsed);

    return reply.send({
      text,
      usage: {
        requests_used: newUsed,
        requests_remaining: remaining,
      },
    });
  });
}
