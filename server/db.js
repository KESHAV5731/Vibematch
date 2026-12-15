import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_AVATARS, ECONOMY_COSTS, GIFTS, PRO_PLAN } from './catalog.js';
import { PostgresStore } from './dbPostgres.js';
import { validateDisplayName } from './moderation.js';
import { safeTokenEquals } from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Async store factory for server startup:
 * - Uses PostgreSQL (Supabase / Neon) when DATABASE_URL is configured.
 * - Falls back to zero-config local SQLite otherwise.
 */
export async function createStore({ dbPath, databaseUrl = process.env.DATABASE_URL } = {}) {
  if (databaseUrl && String(databaseUrl).trim()) {
    const pgStore = new PostgresStore(String(databaseUrl).trim());
    await pgStore.init();
    console.log('[db] Connected to PostgreSQL via DATABASE_URL');
    return pgStore;
  }
  console.log('[db] Using local SQLite storage (set DATABASE_URL for PostgreSQL)');
  return createDatabase(dbPath);
}

/**
 * Synchronous SQLite factory (used directly by unit tests and local fallback).
 */
export function createDatabase(dbPath = path.join(__dirname, 'vibematch.db')) {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      nickname TEXT NOT NULL,
      avatar TEXT NOT NULL,
      gender TEXT NOT NULL DEFAULT 'unspecified',
      region TEXT NOT NULL DEFAULT 'Global',
      coins INTEGER NOT NULL DEFAULT 100,
      is_pro INTEGER NOT NULL DEFAULT 0,
      pro_expires_at INTEGER,
      last_daily_claim INTEGER NOT NULL DEFAULT 0,
      report_count INTEGER NOT NULL DEFAULT 0,
      is_banned INTEGER NOT NULL DEFAULT 0,
      referral_code TEXT,
      referred_by TEXT,
      auth_token TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS referrals (
      id TEXT PRIMARY KEY,
      referrer_id TEXT NOT NULL,
      referred_id TEXT NOT NULL UNIQUE,
      reward_coins INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedbacks (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      rating INTEGER NOT NULL DEFAULT 5,
      category TEXT NOT NULL DEFAULT 'general',
      message TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blocks (
      blocker_id TEXT NOT NULL,
      blocked_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (blocker_id, blocked_id)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      amount INTEGER NOT NULL,
      meta TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      host_id TEXT NOT NULL,
      host_name TEXT NOT NULL,
      entry_coins INTEGER NOT NULL DEFAULT 0,
      is_private INTEGER NOT NULL DEFAULT 0,
      passcode TEXT,
      max_members INTEGER NOT NULL DEFAULT 30,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS room_access (
      room_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      granted_at INTEGER NOT NULL,
      PRIMARY KEY (room_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS friends (
      user_id TEXT NOT NULL,
      friend_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, friend_id)
    );

    CREATE TABLE IF NOT EXISTS direct_messages (
      id TEXT PRIMARY KEY,
      from_id TEXT NOT NULL,
      to_id TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL,
      reported_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  const columns = db.prepare('PRAGMA table_info(rooms)').all();
  if (!columns.some((c) => c.name === 'description')) {
    db.exec("ALTER TABLE rooms ADD COLUMN description TEXT NOT NULL DEFAULT ''");
  }

  const userColumns = db.prepare('PRAGMA table_info(users)').all();
  if (!userColumns.some((c) => c.name === 'referral_code')) {
    db.exec('ALTER TABLE users ADD COLUMN referral_code TEXT');
  }
  if (!userColumns.some((c) => c.name === 'referred_by')) {
    db.exec('ALTER TABLE users ADD COLUMN referred_by TEXT');
  }
  if (!userColumns.some((c) => c.name === 'auth_token')) {
    db.exec('ALTER TABLE users ADD COLUMN auth_token TEXT');
  }

  seedDefaultRooms(db);
  return new VibeStore(db);
}

function seedDefaultRooms(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM rooms').get();
  if (row.count > 0) return;

  const now = Date.now();
  const insert = db.prepare(`
    INSERT INTO rooms (id, title, topic, description, host_id, host_name, entry_coins, is_private, passcode, max_members, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const defaults = [
    [
      'study-late-night',
      'JEE / NEET / College Late Night Study',
      'study',
      'Silent focus + Pomodoro doubts discussion with synced lo-fi beats.',
      'system',
      'Student Hub',
      0,
      0,
      null,
      60,
      now,
    ],
    [
      'tech-dsa-devs',
      'DSA, Web Dev & Placement Prep',
      'tech',
      'Share coding doubts, project feedback, and mock interview tips.',
      'system',
      'CodeCircle',
      0,
      0,
      null,
      50,
      now,
    ],
    [
      'lounge-music-movies',
      'Midnight Music & Movie Watch Party',
      'music',
      'Queue YouTube songs & trailers together and drop live reactions.',
      'system',
      'VibeMatch Host',
      0,
      0,
      null,
      50,
      now,
    ],
    [
      'lounge-desihub',
      'Desi Adda & Chai Talks',
      'chill',
      'Casual Hinglish conversations, memes, and evening chai vibes.',
      'system',
      'VibeMatch Host',
      0,
      0,
      null,
      50,
      now,
    ],
    [
      'lounge-gaming',
      'BGMI / Valorant Squad Finder',
      'gaming',
      'Find teammates fast and hop into voice or custom lobbies.',
      'system',
      'VibeMatch Host',
      0,
      0,
      null,
      40,
      now,
    ],
    [
      'vip-founders',
      'VIP Founders & Creators Club',
      'vip',
      'Exclusive creator & startup networking lounge (25 coins entry).',
      'system',
      'VibeMatch Host',
      25,
      0,
      null,
      25,
      now,
    ],
  ];

  for (const r of defaults) {
    insert.run(...r);
  }
}

export class VibeStore {
  constructor(db) {
    this.db = db;
  }

  close() {
    this.db.close();
  }

  getUser(id) {
    if (!id) return null;
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!row) return null;
    if (!row.referral_code) {
      const code = this.#generateReferralCode();
      this.db.prepare('UPDATE users SET referral_code = ? WHERE id = ?').run(code, id);
      row.referral_code = code;
    }
    return this.#formatUser(row);
  }

  ensureUser(id, profile = {}) {
    const existing = this.getUser(id);
    if (existing) return existing;

    const userId = id || `guest_${randomUUID().slice(0, 12)}`;
    const now = Date.now();
    const randomNum = Math.floor(100 + Math.random() * 900);
    const nickname = (profile.nickname || `Vibe_${randomNum}`).trim().slice(0, 24);
    const avatar =
      profile.avatar || DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)];
    const gender = ['male', 'female', 'nonbinary', 'unspecified'].includes(profile.gender)
      ? profile.gender
      : 'unspecified';
    const region = (profile.region || 'Global').slice(0, 32);
    const referralCode = this.#generateReferralCode();
    const authToken = randomBytes(24).toString('hex');

    this.db
      .prepare(
        `INSERT INTO users (id, nickname, avatar, gender, region, coins, is_pro, referral_code, auth_token, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
      )
      .run(
        userId,
        nickname,
        avatar,
        gender,
        region,
        ECONOMY_COSTS.WELCOME_COINS,
        referralCode,
        authToken,
        now
      );

    this.#logTx(userId, 'welcome', ECONOMY_COSTS.WELCOME_COINS, { note: 'Welcome bonus' });

    if (profile.referralCode) {
      try {
        this.applyReferral(userId, profile.referralCode);
      } catch {
        // Ignore invalid referral code during initial onboarding
      }
    }

    return this.getUser(userId);
  }

  authenticateUser(id, providedToken, profile = {}) {
    if (!id) {
      const user = this.ensureUser(undefined, profile);
      const row = this.db.prepare('SELECT auth_token FROM users WHERE id = ?').get(user.id);
      return { user, authToken: row.auth_token };
    }

    const row = this.db.prepare('SELECT auth_token FROM users WHERE id = ?').get(id);
    if (!row) {
      const user = this.ensureUser(id, profile);
      const created = this.db.prepare('SELECT auth_token FROM users WHERE id = ?').get(user.id);
      return { user, authToken: created.auth_token };
    }

    if (!row.auth_token) {
      const freshToken = randomBytes(24).toString('hex');
      this.db.prepare('UPDATE users SET auth_token = ? WHERE id = ?').run(freshToken, id);
      return { user: this.getUser(id), authToken: freshToken };
    }

    if (!safeTokenEquals(providedToken, row.auth_token)) {
      throw new Error('INVALID_SESSION_TOKEN');
    }

    return { user: this.getUser(id), authToken: row.auth_token };
  }

  verifySessionToken(userId, providedToken) {
    if (!userId || !providedToken) return false;
    const row = this.db.prepare('SELECT auth_token FROM users WHERE id = ?').get(userId);
    if (!row || !row.auth_token) return false;
    return safeTokenEquals(providedToken, row.auth_token);
  }

  updateProfile(userId, { nickname, avatar, gender, region }) {
    const user = this.ensureUser(userId);
    let nextNickname = user.nickname;
    if (nickname !== undefined) {
      const check = validateDisplayName(nickname);
      if (!check.ok) throw new Error(check.error);
      nextNickname = check.cleanName;
    }
    const nextAvatar = avatar ? String(avatar).slice(0, 8) : user.avatar;
    const nextGender = ['male', 'female', 'nonbinary', 'unspecified'].includes(gender)
      ? gender
      : user.gender;
    const nextRegion = region ? String(region).slice(0, 32) : user.region;

    this.db
      .prepare('UPDATE users SET nickname = ?, avatar = ?, gender = ?, region = ? WHERE id = ?')
      .run(nextNickname, nextAvatar, nextGender, nextRegion, userId);

    return this.getUser(userId);
  }

  adjustCoins(userId, amount, type, meta = {}) {
    const delta = Math.trunc(Number(amount));
    if (!Number.isFinite(delta) || delta === 0) {
      throw new Error('Invalid coin amount');
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const user = this.db.prepare('SELECT coins FROM users WHERE id = ?').get(userId);
      if (!user) throw new Error('User not found');
      const nextCoins = user.coins + delta;
      if (nextCoins < 0) {
        throw new Error('INSUFFICIENT_COINS');
      }
      this.db.prepare('UPDATE users SET coins = ? WHERE id = ?').run(nextCoins, userId);
      this.#logTx(userId, type, delta, meta);
      this.db.exec('COMMIT');
      return this.getUser(userId);
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  claimDailyReward(userId) {
    const user = this.ensureUser(userId);
    const now = Date.now();
    const cooldownMs = 24 * 60 * 60 * 1000;
    if (now - user.lastDailyClaim < cooldownMs) {
      const remainingMs = cooldownMs - (now - user.lastDailyClaim);
      return { claimed: false, remainingMs, user };
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db
        .prepare('UPDATE users SET coins = coins + ?, last_daily_claim = ? WHERE id = ?')
        .run(ECONOMY_COSTS.DAILY_REWARD_COINS, now, userId);
      this.#logTx(userId, 'daily_reward', ECONOMY_COSTS.DAILY_REWARD_COINS, {});
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return {
      claimed: true,
      reward: ECONOMY_COSTS.DAILY_REWARD_COINS,
      user: this.getUser(userId),
    };
  }

  claimAdReward(userId) {
    const user = this.ensureUser(userId);
    const now = Date.now();
    const cooldownMs = 5 * 60 * 1000; // 5 minutes between ad rewards
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const maxPerDay = 4;

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const recent = this.db
        .prepare(
          "SELECT created_at FROM transactions WHERE user_id = ? AND type = 'ad_reward' AND created_at > ? ORDER BY created_at DESC"
        )
        .all(userId, dayAgo);

      if (recent.length >= maxPerDay) {
        this.db.exec('ROLLBACK');
        return { claimed: false, reason: 'DAILY_LIMIT', user };
      }

      if (recent[0] && now - recent[0].created_at < cooldownMs) {
        const remainingMs = cooldownMs - (now - recent[0].created_at);
        this.db.exec('ROLLBACK');
        return { claimed: false, reason: 'COOLDOWN', remainingMs, user };
      }

      this.db
        .prepare('UPDATE users SET coins = coins + ? WHERE id = ?')
        .run(ECONOMY_COSTS.AD_REWARD_COINS, userId);
      this.#logTx(userId, 'ad_reward', ECONOMY_COSTS.AD_REWARD_COINS, {
        source: 'rewarded_ad_slot',
      });
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return { claimed: true, reward: ECONOMY_COSTS.AD_REWARD_COINS, user: this.getUser(userId) };
  }

  activatePro(userId) {
    const user = this.ensureUser(userId);
    const now = Date.now();
    const expiresAt = now + 30 * 24 * 60 * 60 * 1000;

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const bonus = user.isPro ? 0 : PRO_PLAN.monthlyBonusCoins;
      this.db
        .prepare('UPDATE users SET is_pro = 1, pro_expires_at = ?, coins = coins + ? WHERE id = ?')
        .run(expiresAt, bonus, userId);
      if (bonus > 0) {
        this.#logTx(userId, 'pro_upgrade', bonus, { plan: PRO_PLAN.id });
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.getUser(userId);
  }

  sendGift(senderId, recipientId, giftId) {
    const gift = GIFTS.find((g) => g.id === giftId);
    if (!gift) throw new Error('Invalid gift');

    const creatorShare = Math.max(1, Math.floor(gift.cost * 0.7));

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const sender = this.db.prepare('SELECT coins FROM users WHERE id = ?').get(senderId);
      if (!sender) throw new Error('Sender not found');
      if (sender.coins < gift.cost) throw new Error('INSUFFICIENT_COINS');

      this.db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(gift.cost, senderId);
      this.#logTx(senderId, 'gift_sent', -gift.cost, { giftId, recipientId });

      if (recipientId && recipientId !== senderId) {
        const recipient = this.db.prepare('SELECT id FROM users WHERE id = ?').get(recipientId);
        if (recipient) {
          this.db
            .prepare('UPDATE users SET coins = coins + ? WHERE id = ?')
            .run(creatorShare, recipientId);
          this.#logTx(recipientId, 'gift_received', creatorShare, { giftId, senderId });
        }
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return {
      gift,
      creatorShare,
      sender: this.getUser(senderId),
      recipient: recipientId ? this.getUser(recipientId) : null,
    };
  }

  getTransactions(userId, limit = 20) {
    return this.db
      .prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
      .all(userId, limit)
      .map((row) => ({
        ...row,
        meta: row.meta ? JSON.parse(row.meta) : {},
      }));
  }

  listRooms(userId) {
    const rooms = this.db
      .prepare('SELECT * FROM rooms ORDER BY entry_coins ASC, created_at DESC')
      .all();
    const accessRows = userId
      ? this.db.prepare('SELECT room_id FROM room_access WHERE user_id = ?').all(userId)
      : [];
    const unlockedSet = new Set(accessRows.map((r) => r.room_id));

    return rooms.map((r) => ({
      id: r.id,
      title: r.title,
      topic: r.topic,
      description: r.description || '',
      hostId: r.host_id,
      hostName: r.host_name,
      entryCoins: r.entry_coins,
      isPrivate: Boolean(r.is_private),
      hasPasscode: Boolean(r.passcode),
      maxMembers: r.max_members,
      unlocked: r.entry_coins === 0 || r.host_id === userId || unlockedSet.has(r.id),
      createdAt: r.created_at,
    }));
  }

  getUnlockedFeatures(userId) {
    if (!userId) return [];
    return this.db
      .prepare("SELECT room_id FROM room_access WHERE user_id = ? AND room_id LIKE 'feat:%'")
      .all(userId)
      .map((r) => r.room_id.slice(5));
  }

  unlockFeature(userId, featureKey, cost = 0, txType = 'feature_unlock') {
    const user = this.ensureUser(userId);
    const key = `feat:${String(featureKey || '').trim()}`;
    const existing = this.db
      .prepare('SELECT 1 FROM room_access WHERE room_id = ? AND user_id = ?')
      .get(key, userId);

    if (existing || user.isPro || cost <= 0) {
      if (!existing && cost <= 0) {
        this.db
          .prepare('INSERT OR IGNORE INTO room_access (room_id, user_id, granted_at) VALUES (?, ?, ?)')
          .run(key, userId, Date.now());
      }
      return { unlocked: true, user, features: this.getUnlockedFeatures(userId) };
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const fresh = this.db.prepare('SELECT coins FROM users WHERE id = ?').get(userId);
      if (!fresh || fresh.coins < cost) throw new Error('INSUFFICIENT_COINS');

      this.db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(cost, userId);
      this.#logTx(userId, txType, -cost, { featureKey });
      this.db
        .prepare('INSERT OR IGNORE INTO room_access (room_id, user_id, granted_at) VALUES (?, ?, ?)')
        .run(key, userId, Date.now());
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return { unlocked: true, user: this.getUser(userId), features: this.getUnlockedFeatures(userId) };
  }

  createRoom({
    hostId,
    title,
    topic,
    description = '',
    entryCoins = 0,
    isPrivate = false,
    passcode = null,
    maxMembers = 35,
  }) {
    const host = this.ensureUser(hostId);
    const id = `room_${randomUUID().slice(0, 8)}`;
    const cleanTitle = String(title || '').trim().slice(0, 48);
    if (!cleanTitle) throw new Error('Room title is required');

    const cleanTopic = String(topic || 'study').trim().slice(0, 24);
    const cleanDesc = String(description || '').trim().slice(0, 140);
    const fee = Math.max(0, Math.min(500, Math.trunc(Number(entryCoins) || 0)));
    const cleanPass = passcode ? String(passcode).trim().slice(0, 20) : null;
    const cap = Math.max(2, Math.min(100, Math.trunc(Number(maxMembers) || 35)));
    const now = Date.now();

    this.db
      .prepare(
        `INSERT INTO rooms (id, title, topic, description, host_id, host_name, entry_coins, is_private, passcode, max_members, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        cleanTitle,
        cleanTopic,
        cleanDesc,
        host.id,
        host.nickname,
        fee,
        isPrivate ? 1 : 0,
        cleanPass,
        cap,
        now
      );

    this.db
      .prepare('INSERT OR IGNORE INTO room_access (room_id, user_id, granted_at) VALUES (?, ?, ?)')
      .run(id, host.id, now);

    return this.listRooms(host.id).find((r) => r.id === id);
  }

  unlockRoom(roomId, userId, passcodeAttempt = '') {
    const room = this.db.prepare('SELECT * FROM rooms WHERE id = ?').get(roomId);
    if (!room) throw new Error('Room not found');
    const user = this.ensureUser(userId);

    const existing = this.db
      .prepare('SELECT 1 FROM room_access WHERE room_id = ? AND user_id = ?')
      .get(roomId, userId);

    if (existing || room.host_id === userId) {
      return { unlocked: true, user };
    }

    if (room.passcode && room.passcode !== String(passcodeAttempt || '').trim()) {
      throw new Error('INVALID_PASSCODE');
    }

    const now = Date.now();
    if (room.entry_coins > 0) {
      this.db.exec('BEGIN IMMEDIATE');
      try {
        const fresh = this.db.prepare('SELECT coins FROM users WHERE id = ?').get(userId);
        if (fresh.coins < room.entry_coins) throw new Error('INSUFFICIENT_COINS');

        this.db
          .prepare('UPDATE users SET coins = coins - ? WHERE id = ?')
          .run(room.entry_coins, userId);
        this.#logTx(userId, 'room_entry', -room.entry_coins, { roomId, title: room.title });

        if (room.host_id !== 'system') {
          const hostPayout = Math.max(1, Math.floor(room.entry_coins * 0.8));
          this.db
            .prepare('UPDATE users SET coins = coins + ? WHERE id = ?')
            .run(hostPayout, room.host_id);
          this.#logTx(room.host_id, 'room_payout', hostPayout, { roomId, fromUserId: userId });
        }

        this.db
          .prepare('INSERT OR IGNORE INTO room_access (room_id, user_id, granted_at) VALUES (?, ?, ?)')
          .run(roomId, userId, now);
        this.db.exec('COMMIT');
      } catch (err) {
        this.db.exec('ROLLBACK');
        throw err;
      }
    } else {
      this.db
        .prepare('INSERT OR IGNORE INTO room_access (room_id, user_id, granted_at) VALUES (?, ?, ?)')
        .run(roomId, userId, now);
    }

    return { unlocked: true, user: this.getUser(userId) };
  }

  addMutualFriends(userA, userB) {
    if (!userA || !userB || userA === userB) return;
    const now = Date.now();
    const stmt = this.db.prepare(
      'INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)'
    );
    stmt.run(userA, userB, now);
    stmt.run(userB, userA, now);
  }

  getFriends(userId) {
    return this.db
      .prepare(
        `SELECT u.id, u.nickname, u.avatar, u.region, u.is_pro, f.created_at AS connected_at
         FROM friends f
         JOIN users u ON u.id = f.friend_id
         WHERE f.user_id = ?
         ORDER BY f.created_at DESC`
      )
      .all(userId)
      .map((r) => ({
        id: r.id,
        nickname: r.nickname,
        avatar: r.avatar,
        region: r.region,
        isPro: Boolean(r.is_pro),
        connectedAt: r.connected_at,
      }));
  }

  saveDirectMessage(fromId, toId, text) {
    const id = randomUUID();
    const now = Date.now();
    const clean = String(text || '').trim().slice(0, 600);
    if (!clean) throw new Error('Empty message');
    this.db
      .prepare('INSERT INTO direct_messages (id, from_id, to_id, text, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, fromId, toId, clean, now);
    return { id, fromId, toId, text: clean, createdAt: now };
  }

  getDirectMessages(userA, userB, limit = 50) {
    return this.db
      .prepare(
        `SELECT * FROM direct_messages
         WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)
         ORDER BY created_at ASC
         LIMIT ?`
      )
      .all(userA, userB, userB, userA, limit)
      .map((r) => ({
        id: r.id,
        fromId: r.from_id,
        toId: r.to_id,
        text: r.text,
        createdAt: r.created_at,
      }));
  }

  fileReport(reporterId, reportedId, reason = 'inappropriate') {
    const id = randomUUID();
    const now = Date.now();
    this.db
      .prepare('INSERT INTO reports (id, reporter_id, reported_id, reason, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, reporterId, reportedId, String(reason).slice(0, 120), now);

    this.blockUser(reporterId, reportedId);

    this.db.prepare('UPDATE users SET report_count = report_count + 1 WHERE id = ?').run(reportedId);
    const target = this.db.prepare('SELECT report_count FROM users WHERE id = ?').get(reportedId);
    if (target && target.report_count >= 5) {
      this.db.prepare('UPDATE users SET is_banned = 1 WHERE id = ?').run(reportedId);
    }
    return { reportId: id, totalReports: target?.report_count ?? 1 };
  }

  blockUser(blockerId, blockedId) {
    if (!blockerId || !blockedId || blockerId === blockedId) return;
    this.db
      .prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)')
      .run(blockerId, blockedId, Date.now());
  }

  getBlockedIds(userId) {
    if (!userId) return [];
    return this.db
      .prepare('SELECT blocked_id FROM blocks WHERE blocker_id = ?')
      .all(userId)
      .map((r) => r.blocked_id);
  }

  applyReferral(userId, rawCode) {
    const cleanCode = String(rawCode || '').trim().toUpperCase();
    if (!cleanCode) throw new Error('Referral code is required');

    const user = this.ensureUser(userId);
    if (user.referredBy) throw new Error('REFERRAL_ALREADY_USED');

    const referrer = this.db
      .prepare('SELECT id, nickname FROM users WHERE UPPER(referral_code) = ?')
      .get(cleanCode);
    if (!referrer) throw new Error('INVALID_REFERRAL_CODE');
    if (referrer.id === userId) throw new Error('CANNOT_REFER_SELF');

    const now = Date.now();
    const rewardNew = ECONOMY_COSTS.REFERRAL_REWARD_NEW_USER;
    const rewardRef = ECONOMY_COSTS.REFERRAL_REWARD_REFERRER;

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const existing = this.db
        .prepare('SELECT 1 FROM referrals WHERE referred_id = ?')
        .get(userId);
      if (existing) throw new Error('REFERRAL_ALREADY_USED');

      this.db
        .prepare('INSERT INTO referrals (id, referrer_id, referred_id, reward_coins, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(randomUUID(), referrer.id, userId, rewardRef, now);

      this.db
        .prepare('UPDATE users SET referred_by = ?, coins = coins + ? WHERE id = ?')
        .run(referrer.id, rewardNew, userId);
      this.#logTx(userId, 'referral_bonus', rewardNew, { referrerId: referrer.id, code: cleanCode });

      this.db
        .prepare('UPDATE users SET coins = coins + ? WHERE id = ?')
        .run(rewardRef, referrer.id);
      this.#logTx(referrer.id, 'referral_reward', rewardRef, { referredId: userId, code: cleanCode });

      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return {
      applied: true,
      rewardNewUser: rewardNew,
      rewardReferrer: rewardRef,
      referrerId: referrer.id,
      referrerName: referrer.nickname,
      user: this.getUser(userId),
      referrer: this.getUser(referrer.id),
    };
  }

  getReferralStats(userId) {
    const user = this.ensureUser(userId);
    const row = this.db
      .prepare('SELECT COUNT(*) AS count, COALESCE(SUM(reward_coins), 0) AS earned FROM referrals WHERE referrer_id = ?')
      .get(userId);

    return {
      referralCode: user.referralCode,
      referredBy: user.referredBy,
      referredCount: row?.count || 0,
      totalEarned: row?.earned || 0,
      rewardPerInvite: ECONOMY_COSTS.REFERRAL_REWARD_REFERRER,
      friendWelcomeBonus: ECONOMY_COSTS.REFERRAL_REWARD_NEW_USER,
    };
  }

  submitFeedback({ userId = null, rating = 5, category = 'general', message }) {
    const cleanMsg = String(message || '').trim().slice(0, 800);
    if (!cleanMsg) throw new Error('Feedback message is required');
    const cleanRating = Math.max(1, Math.min(5, Math.trunc(Number(rating) || 5)));
    const cleanCat = ['general', 'feature', 'ui', 'bug'].includes(category) ? category : 'general';
    const id = randomUUID();
    const now = Date.now();

    this.db
      .prepare(
        'INSERT INTO feedbacks (id, user_id, rating, category, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(id, userId || null, cleanRating, cleanCat, cleanMsg, now);

    return { id, userId, rating: cleanRating, category: cleanCat, message: cleanMsg, createdAt: now };
  }

  deleteUserData(userId) {
    if (!userId) return { deleted: false };
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare('DELETE FROM direct_messages WHERE from_id = ? OR to_id = ?').run(userId, userId);
      this.db.prepare('DELETE FROM friends WHERE user_id = ? OR friend_id = ?').run(userId, userId);
      this.db.prepare('DELETE FROM blocks WHERE blocker_id = ? OR blocked_id = ?').run(userId, userId);
      this.db.prepare('DELETE FROM room_access WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM referrals WHERE referrer_id = ? OR referred_id = ?').run(userId, userId);
      this.db.prepare('DELETE FROM feedbacks WHERE user_id = ?').run(userId);
      this.db.prepare('DELETE FROM reports WHERE reporter_id = ?').run(userId);
      this.db.prepare('DELETE FROM users WHERE id = ?').run(userId);
      this.db.exec('COMMIT');
      return { deleted: true };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  #generateReferralCode() {
    return `VIBE${randomUUID().replace(/-/g, '').slice(0, 5).toUpperCase()}`;
  }

  #logTx(userId, type, amount, meta) {
    this.db
      .prepare('INSERT INTO transactions (id, user_id, type, amount, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), userId, type, amount, JSON.stringify(meta || {}), Date.now());
  }

  #formatUser(row) {
    return {
      id: row.id,
      nickname: row.nickname,
      avatar: row.avatar,
      gender: row.gender,
      region: row.region,
      coins: row.coins,
      isPro: Boolean(row.is_pro),
      proExpiresAt: row.pro_expires_at,
      lastDailyClaim: row.last_daily_claim,
      reportCount: row.report_count,
      isBanned: Boolean(row.is_banned),
      referralCode: row.referral_code,
      referredBy: row.referred_by,
      createdAt: row.created_at,
    };
  }
}
