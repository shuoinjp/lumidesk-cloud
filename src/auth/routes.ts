import { FastifyInstance } from 'fastify';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { stmts, getRemainingRequests } from '../db';

// ── 辅助：生成 JWT ────────────────────────────────────────────────────────────

function signToken(userId: number, email: string): string {
  const secret = process.env.JWT_SECRET || 'change-me-in-production';
  return jwt.sign({ userId, email }, secret, { expiresIn: '30d' });
}

// ── Schema ────────────────────────────────────────────────────────────────────

const RegisterSchema = z.object({
  email: z.string().email('邮箱格式无效'),
  password: z.string().min(8, '密码至少 8 位'),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const AppleSchema = z.object({
  identityToken: z.string().min(1),
  email: z.string().email().optional(),
  fullName: z.string().optional(),
});

// ── Routes ────────────────────────────────────────────────────────────────────

export async function authRoutes(app: FastifyInstance) {
  // POST /v1/auth/register
  app.post('/register', async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'validation_error', details: parsed.error.errors });
    }
    const { email, password } = parsed.data;

    // 检查邮箱是否已注册
    const existing = stmts.findUserByEmail.get(email);
    if (existing) {
      return reply.code(409).send({ error: 'email_exists', message: '该邮箱已注册' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const result = stmts.createUser.run(email, password_hash, null);
    const userId = result.lastInsertRowid as number;

    const token = signToken(userId, email);
    const remaining = getRemainingRequests(userId, 0);

    return reply.code(201).send({
      token,
      user: { id: userId, email, isPro: false, requestsRemaining: remaining },
    });
  });

  // POST /v1/auth/login
  app.post('/login', async (request, reply) => {
    const parsed = LoginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'validation_error', details: parsed.error.errors });
    }
    const { email, password } = parsed.data;

    const user = stmts.findUserByEmail.get(email) as any;
    if (!user || !user.password_hash) {
      return reply.code(401).send({ error: 'invalid_credentials', message: '邮箱或密码错误' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return reply.code(401).send({ error: 'invalid_credentials', message: '邮箱或密码错误' });
    }

    stmts.updateLastSeen.run(user.id);
    const token = signToken(user.id, user.email);
    const remaining = getRemainingRequests(user.id, user.is_pro);

    return reply.send({
      token,
      user: { id: user.id, email: user.email, isPro: Boolean(user.is_pro), requestsRemaining: remaining },
    });
  });

  // POST /v1/auth/apple
  app.post('/apple', async (request, reply) => {
    const parsed = AppleSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'validation_error', details: parsed.error.errors });
    }
    const { identityToken, email, fullName } = parsed.data;

    // 简化处理：解码 JWT payload 中的 sub 字段作为 apple_user_id
    // 生产环境应使用 Apple 公钥验证签名
    let appleUserId: string;
    try {
      const payloadBase64 = identityToken.split('.')[1];
      const payloadJson = Buffer.from(payloadBase64, 'base64').toString('utf-8');
      const payload = JSON.parse(payloadJson);
      appleUserId = payload.sub;
      if (!appleUserId) throw new Error('missing sub');
    } catch {
      return reply.code(400).send({ error: 'invalid_identity_token', message: 'identityToken 无效' });
    }

    // 查找或创建用户
    let user = stmts.findUserByAppleId.get(appleUserId) as any;
    if (!user) {
      const resolvedEmail = email || `apple_${appleUserId}@apple.placeholder`;
      const result = stmts.createUser.run(
        resolvedEmail,
        null,
        appleUserId,
      );
      const userId = result.lastInsertRowid as number;
      user = stmts.findUserById.get(userId);
    } else {
      stmts.updateLastSeen.run(user.id);
    }

    const token = signToken(user.id, user.email);
    const remaining = getRemainingRequests(user.id, user.is_pro);

    return reply.send({
      token,
      user: { id: user.id, email: user.email, isPro: Boolean(user.is_pro), requestsRemaining: remaining },
    });
  });

  // GET /v1/auth/google/start — 发起 Google OAuth，完成后重定向到 lumidesk://auth?token=xxx
  app.get('/google/start', async (request, reply) => {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
    const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
    const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI ||
      (process.env.BACKEND_URL || 'https://lumidesk-cloud.onrender.com') + '/v1/auth/google/callback';

    if (!GOOGLE_CLIENT_ID) {
      return reply.code(503).send({ error: 'google_not_configured', message: 'Google OAuth 未配置' });
    }

    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
    });
    return reply.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  });

  // GET /v1/auth/google/callback — Google 授权码回调，换取 token 后重定向回 App
  app.get('/google/callback', async (request, reply) => {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
    const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
    const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI ||
      (process.env.BACKEND_URL || 'https://lumidesk-cloud.onrender.com') + '/v1/auth/google/callback';

    const query = request.query as any;
    const code: string = query.code || '';
    if (!code) {
      return reply.redirect('lumidesk://auth?error=no_code');
    }

    try {
      // 用授权码换取 access_token + id_token
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          redirect_uri: REDIRECT_URI,
          grant_type: 'authorization_code',
        }).toString(),
      });
      const tokenData = await tokenRes.json() as any;
      if (!tokenData.id_token) throw new Error('no id_token');

      // 解码 id_token payload
      const payloadBase64 = tokenData.id_token.split('.')[1];
      const payload = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf-8'));
      const googleUserId: string = payload.sub;
      const email: string = payload.email;
      if (!googleUserId || !email) throw new Error('missing fields');

      // 查找或创建用户
      const googleKey = `google:${googleUserId}`;
      let user = stmts.findUserByAppleId.get(googleKey) as any;
      if (!user) {
        const existing = stmts.findUserByEmail.get(email) as any;
        if (existing) {
          stmts.updateLastSeen.run(existing.id);
          user = existing;
        } else {
          const result = stmts.createUser.run(email, null, googleKey);
          user = stmts.findUserById.get(result.lastInsertRowid as number);
        }
      } else {
        stmts.updateLastSeen.run(user.id);
      }

      const appToken = signToken(user.id, user.email);
      // 重定向回 App，ASWebAuthenticationSession 会捕获 lumidesk:// scheme
      return reply.redirect(`lumidesk://auth?token=${encodeURIComponent(appToken)}`);
    } catch (err: any) {
      return reply.redirect(`lumidesk://auth?error=${encodeURIComponent(err.message || 'unknown')}`);
    }
  });

  // POST /v1/auth/google
  // 接收客户端通过浏览器 Google OAuth 回调后的 id_token
  // TODO: 生产环境应使用 google-auth-library 验证 id_token 签名
  app.post('/google', async (request, reply) => {
    const body = request.body as any;
    const idToken: string = body?.idToken || '';
    if (!idToken) {
      return reply.code(400).send({ error: 'missing_id_token', message: 'idToken 必填' });
    }

    // 解码 id_token payload（不验证签名，仅用于开发/演示）
    let googleUserId: string;
    let email: string;
    try {
      const payloadBase64 = idToken.split('.')[1];
      const payloadJson = Buffer.from(payloadBase64, 'base64url').toString('utf-8');
      const payload = JSON.parse(payloadJson);
      googleUserId = payload.sub;
      email = payload.email;
      if (!googleUserId || !email) throw new Error('missing fields');
    } catch {
      return reply.code(400).send({ error: 'invalid_id_token', message: 'idToken 无效' });
    }

    // 查找或创建用户（google_user_id 存储在 apple_user_id 字段的 google: 前缀）
    const googleKey = `google:${googleUserId}`;
    let user = stmts.findUserByAppleId.get(googleKey) as any;
    if (!user) {
      // 检查邮箱是否已有账号，有则关联
      const existing = stmts.findUserByEmail.get(email) as any;
      if (existing) {
        stmts.updateLastSeen.run(existing.id);
        user = existing;
      } else {
        const result = stmts.createUser.run(email, null, googleKey);
        const userId = result.lastInsertRowid as number;
        user = stmts.findUserById.get(userId);
      }
    } else {
      stmts.updateLastSeen.run(user.id);
    }

    const token = signToken(user.id, user.email);
    const remaining = getRemainingRequests(user.id, user.is_pro);

    return reply.send({
      token,
      user: { id: user.id, email: user.email, isPro: Boolean(user.is_pro), requestsRemaining: remaining },
    });
  });
}

