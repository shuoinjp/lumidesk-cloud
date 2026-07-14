// Node 24 内置 node:sqlite（无需 better-sqlite3 原生编译）
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_PATH || './data/lumidesk.db';

// 确保数据目录存在
const dbDir = path.dirname(path.resolve(dbPath));
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(dbPath);

// 启用 WAL 模式提升并发性能
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

// ── Schema 迁移 ──────────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    email          TEXT UNIQUE NOT NULL,
    password_hash  TEXT,
    apple_user_id  TEXT UNIQUE,
    is_pro         INTEGER DEFAULT 0,
    created_at     TEXT DEFAULT (datetime('now')),
    last_seen      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS usage (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         INTEGER REFERENCES users(id),
    date            TEXT NOT NULL,
    requests_count  INTEGER DEFAULT 0,
    UNIQUE(user_id, date)
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id),
    token_hash  TEXT NOT NULL,
    created_at  TEXT DEFAULT (datetime('now')),
    expires_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_store_subscriptions (
    id                       INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id                  INTEGER NOT NULL REFERENCES users(id),
    original_transaction_id  TEXT UNIQUE NOT NULL,
    latest_transaction_id    TEXT UNIQUE NOT NULL,
    product_id               TEXT NOT NULL,
    environment              TEXT NOT NULL,
    expires_at_ms            INTEGER,
    revoked_at_ms            INTEGER,
    updated_at               TEXT DEFAULT (datetime('now'))
  );
`);

// ── 常用 prepared statements ─────────────────────────────────────────────────

// ── 常用 prepared statements ─────────────────────────────────────────────────

export const stmts = {
  // users
  createUser: db.prepare(
    `INSERT INTO users (email, password_hash, apple_user_id) VALUES (?, ?, ?)`
  ),
  findUserByEmail: db.prepare(
    `SELECT * FROM users WHERE email = ?`
  ),
  findUserById: db.prepare(
    `SELECT * FROM users WHERE id = ?`
  ),
  findUserByAppleId: db.prepare(
    `SELECT * FROM users WHERE apple_user_id = ?`
  ),
  updateLastSeen: db.prepare(
    `UPDATE users SET last_seen = datetime('now') WHERE id = ?`
  ),
  updateIsPro: db.prepare(
    `UPDATE users SET is_pro = ? WHERE id = ?`
  ),
  deleteUsageForUser: db.prepare(`DELETE FROM usage WHERE user_id = ?`),
  deleteSessionsForUser: db.prepare(`DELETE FROM sessions WHERE user_id = ?`),
  deleteSubscriptionsForUser: db.prepare(`DELETE FROM app_store_subscriptions WHERE user_id = ?`),
  deleteUserById: db.prepare(`DELETE FROM users WHERE id = ?`),

  // usage
  getTodayUsage: db.prepare(
    `SELECT requests_count FROM usage WHERE user_id = ? AND date = date('now')`
  ),
  upsertUsage: db.prepare(`
    INSERT INTO usage (user_id, date, requests_count)
    VALUES (?, date('now'), 1)
    ON CONFLICT(user_id, date) DO UPDATE SET requests_count = requests_count + 1
  `),

  // sessions
  createSession: db.prepare(
    `INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)`
  ),
  deleteSession: db.prepare(
    `DELETE FROM sessions WHERE token_hash = ?`
  ),
  findSession: db.prepare(
    `SELECT * FROM sessions WHERE token_hash = ? AND expires_at > datetime('now')`
  ),

  findSubscriptionByOriginalTransaction: db.prepare(
    `SELECT * FROM app_store_subscriptions WHERE original_transaction_id = ?`
  ),
  upsertSubscription: db.prepare(`
    INSERT INTO app_store_subscriptions (
      user_id, original_transaction_id, latest_transaction_id, product_id,
      environment, expires_at_ms, revoked_at_ms, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(original_transaction_id) DO UPDATE SET
      latest_transaction_id = excluded.latest_transaction_id,
      product_id = excluded.product_id,
      environment = excluded.environment,
      expires_at_ms = excluded.expires_at_ms,
      revoked_at_ms = excluded.revoked_at_ms,
      updated_at = datetime('now')
  `),
};

export function deleteAccount(userId: number): void {
  db.exec('BEGIN IMMEDIATE');
  try {
    stmts.deleteUsageForUser.run(userId);
    stmts.deleteSessionsForUser.run(userId);
    stmts.deleteSubscriptionsForUser.run(userId);
    stmts.deleteUserById.run(userId);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// ── 辅助函数 ─────────────────────────────────────────────────────────────────

export const FREE_DAILY_LIMIT = 10;
export const PRO_DAILY_LIMIT = 200;

export function getDailyLimit(isPro: number | boolean): number {
  return isPro ? PRO_DAILY_LIMIT : FREE_DAILY_LIMIT;
}

export function getTodayUsageCount(userId: number): number {
  const row = stmts.getTodayUsage.get(userId) as { requests_count: number } | undefined;
  return row?.requests_count ?? 0;
}

export function getRemainingRequests(userId: number, isPro: number | boolean): number {
  const used = getTodayUsageCount(userId);
  const limit = getDailyLimit(isPro);
  return Math.max(0, limit - used);
}
