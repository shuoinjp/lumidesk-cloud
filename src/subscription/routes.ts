import fs from 'fs';
import path from 'path';
import { FastifyInstance } from 'fastify';
import { Environment, SignedDataVerifier } from '@apple/app-store-server-library';
import { z } from 'zod';
import { verifyJWT } from '../auth/middleware';
import { stmts, getTodayUsageCount, getDailyLimit } from '../db';

const VerifySchema = z.object({ signedTransaction: z.string().min(100) });
const allowedProducts = new Set(
  (process.env.APPLE_PRODUCT_IDS || 'com.zhoushuo.lumidesk.pro.monthly')
    .split(',').map((value) => value.trim()).filter(Boolean),
);

function rootCertificates(): Buffer[] {
  return ['AppleIncRootCertificate.cer', 'AppleRootCA-G2.cer', 'AppleRootCA-G3.cer']
    .map((filename) => fs.readFileSync(path.join(process.cwd(), 'certs', filename)));
}

function verifier(environment: Environment): SignedDataVerifier {
  const appAppleId = process.env.APPLE_APP_ID ? Number(process.env.APPLE_APP_ID) : undefined;
  if (environment === Environment.PRODUCTION && !appAppleId) {
    throw new Error('APPLE_APP_ID is required for production transaction verification');
  }
  return new SignedDataVerifier(
    rootCertificates(),
    true,
    environment,
    process.env.APPLE_BUNDLE_ID || 'com.zhoushuo.lumidesk',
    appAppleId,
  );
}

async function verifyTransaction(signedTransaction: string) {
  try {
    return await verifier(Environment.PRODUCTION).verifyAndDecodeTransaction(signedTransaction);
  } catch (productionError) {
    if (process.env.NODE_ENV === 'production' && !process.env.APPLE_APP_ID) throw productionError;
    return verifier(Environment.SANDBOX).verifyAndDecodeTransaction(signedTransaction);
  }
}

export async function subscriptionRoutes(app: FastifyInstance) {
  app.get('/status', { preHandler: verifyJWT }, async (request, reply) => {
    const { userId } = request.user!;
    const user = stmts.findUserById.get(userId) as any;
    if (!user) return reply.code(404).send({ error: 'user_not_found' });
    const usedToday = getTodayUsageCount(userId);
    const dailyLimit = getDailyLimit(user.is_pro);
    return reply.send({
      isPro: Boolean(user.is_pro),
      dailyLimit,
      requestsUsedToday: usedToday,
      requestsRemaining: Math.max(0, dailyLimit - usedToday),
    });
  });

  // StoreKit 2 Transaction.jwsRepresentation only. Legacy opaque receipts and
  // unsigned client booleans are deliberately rejected.
  app.post('/verify', { preHandler: verifyJWT }, async (request, reply) => {
    const parsed = VerifySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'validation_error', message: 'signedTransaction 必填' });
    }
    try {
      const transaction = await verifyTransaction(parsed.data.signedTransaction);
      const productId = transaction.productId;
      const originalId = transaction.originalTransactionId;
      const transactionId = transaction.transactionId;
      if (!productId || !originalId || !transactionId || !allowedProducts.has(productId)) {
        return reply.code(400).send({ error: 'invalid_product' });
      }
      const existing = stmts.findSubscriptionByOriginalTransaction.get(originalId) as any;
      if (existing && existing.user_id !== request.user!.userId) {
        return reply.code(409).send({ error: 'transaction_linked_to_another_account' });
      }
      const now = Date.now();
      const active = !transaction.revocationDate && (!transaction.expiresDate || transaction.expiresDate > now);
      stmts.upsertSubscription.run(
        request.user!.userId,
        originalId,
        transactionId,
        productId,
        transaction.environment || 'Unknown',
        transaction.expiresDate ?? null,
        transaction.revocationDate ?? null,
      );
      stmts.updateIsPro.run(active ? 1 : 0, request.user!.userId);
      return reply.send({ success: true, isPro: active, productId, expiresAt: transaction.expiresDate ?? null });
    } catch (error) {
      request.log.warn({ error }, 'App Store transaction verification failed');
      return reply.code(400).send({ error: 'invalid_signed_transaction' });
    }
  });
}
