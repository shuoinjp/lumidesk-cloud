import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import { stmts } from '../db';
import { jwtSecret } from './security';

export interface JwtPayload {
  userId: number;
  email: string;
  tokenType: 'access';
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
  try {
    const payload = jwt.verify(token, jwtSecret(), {
      algorithms: ['HS256'],
      issuer: 'sureos-cloud',
      audience: 'sureos-capture',
    }) as JwtPayload;
    if (payload.tokenType !== 'access' || !stmts.findUserById.get(payload.userId)) {
      throw new Error('account no longer exists');
    }
    request.user = payload;
  } catch {
    return reply.code(401).send({ error: 'invalid_token', message: 'Token 无效或已过期' });
  }
}
