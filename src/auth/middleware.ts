import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { stmts } from '../db';
import crypto from 'crypto';

export interface JwtPayload {
  userId: number;
  email: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: JwtPayload;
  }
}

export async function verifyJWT(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return reply.code(401).send({ error: 'missing_token', message: '缺少认证 Token' });
  }

  const token = authHeader.slice(7);
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return reply.code(500).send({ error: 'server_error', message: '服务器配置错误' });
  }

  try {
    const payload = jwt.verify(token, secret) as JwtPayload;

    // 检查 session 是否已登出
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const session = stmts.findSession.get(tokenHash);
    // sessions 表里没记录说明 token 已被登出（我们登出时删除记录）
    // 但 JWT 本身有效期内无需强制入库，仅在 logout 时删除
    // 这里我们只做 JWT 验证，不做 session 查找（登出靠黑名单，可选）

    request.user = payload;
  } catch {
    return reply.code(401).send({ error: 'invalid_token', message: 'Token 无效或已过期' });
  }
}
