import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { DEFAULT_AVATARS, ECONOMY_COSTS, GIFTS, PRO_PLAN } from './catalog.js';
import { validateDisplayName } from './moderation.js';
import { safeTokenEquals } from './security.js';

const { Pool } = pg;

export class PostgresStore {
  constructor(connectionString) {
    const needsSsl =
      !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1');
    this.pool = new Pool({
      connectionString,
      ssl: needsSsl ? { rejectUnauthorized: false } : false,
    });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        nickname TEXT NOT NULL,
        avatar TEXT NOT NULL,
        gender TEXT NOT NULL DEFAULT 'unspecified',
        region TEXT NOT NULL DEFAULT 'Global',
        coins INTEGER NOT NULL DEFAULT 100,
        is_pro INTEGER NOT NULL DEFAULT 0,
        pro_expires_at BIGINT,
        last_daily_claim BIGINT NOT NULL DEFAULT 0,
        report_count INTEGER NOT NULL DEFAULT 0,
        is_banned INTEGER NOT NULL DEFAULT 0,
        referral_code TEXT,
        referred_by TEXT,
        auth_token TEXT,
        created_at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        amount INTEGER NOT NULL,
        meta TEXT,
        created_at BIGINT NOT NULL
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
        created_at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS room_access (
        room_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        granted_at BIGINT NOT NULL,
        PRIMARY KEY (room_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS friends (
        user_id TEXT NOT NULL,
        friend_id TEXT NOT NULL,
        created_at BIGINT NOT NULL,
        PRIMARY KEY (user_id, friend_id)
      );

      CREATE TABLE IF NOT EXISTS direct_messages (
        id TEXT PRIMARY KEY,
        from_id TEXT NOT NULL,
        to_id TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        reporter_id TEXT NOT NULL,
        reported_id TEXT NOT NULL,
        reason TEXT NOT NULL,
        created_at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS referrals (
        id TEXT PRIMARY KEY,
        referrer_id TEXT NOT NULL,
        referred_id TEXT NOT NULL UNIQUE,
        reward_coins INTEGER NOT NULL,
        created_at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS feedbacks (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        rating INTEGER NOT NULL DEFAULT 5,
        category TEXT NOT NULL DEFAULT 'general',
        message TEXT NOT NULL,
        created_at BIGINT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS blocks (
        blocker_id TEXT NOT NULL,
        blocked_id TEXT NOT NULL,
        created_at BIGINT NOT NULL,
        PRIMARY KEY (blocker_id, blocked_id)
      );
    `);

    await this.pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_token TEXT');
    await this.#seedDefaultRooms();
  }

  async #seedDefaultRooms() {
    const { rows } = await this.pool.query('SELECT COUNT(*)::int AS count FROM rooms');
    if (rows[0].count > 0) return;

    const now = Date.now();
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
      await this.pool.query(
        `INSERT INTO rooms (id, title, topic, description, host_id, host_name, entry_coins, is_private, passcode, max_members, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT (id) DO NOTHING`,
        r
      );
    }
  }

  async close() {
    await this.pool.end();
  }

  async getUser(id) {
    if (!id) return null;
    const { rows } = await this.pool.query('SELECT * FROM users WHERE id = $1', [id]);
    if (!rows[0]) return null;
    const row = rows[0];
    if (!row.referral_code) {
      const code = this.#generateReferralCode();
      await this.pool.query('UPDATE users SET referral_code = $1 WHERE id = $2', [code, id]);
      row.referral_code = code;
    }
    return this.#formatUser(row);
  }

  async ensureUser(id, profile = {}) {
    const existing = await this.getUser(id);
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

    await this.pool.query(
      `INSERT INTO users (id, nickname, avatar, gender, region, coins, is_pro, referral_code, auth_token, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9)`,
      [
        userId,
        nickname,
        avatar,
        gender,
        region,
        ECONOMY_COSTS.WELCOME_COINS,
        referralCode,
        authToken,
        now,
      ]
    );

    await this.#logTx(this.pool, userId, 'welcome', ECONOMY_COSTS.WELCOME_COINS, {
      note: 'Welcome bonus',
    });

    if (profile.referralCode) {
      try {
        await this.applyReferral(userId, profile.referralCode);
      } catch {
        // Ignore invalid referral on initial registration
      }
    }

    return this.getUser(userId);
  }

  async authenticateUser(id, providedToken, profile = {}) {
    if (!id) {
      const user = await this.ensureUser(undefined, profile);
      const { rows } = await this.pool.query('SELECT auth_token FROM users WHERE id = $1', [
        user.id,
      ]);
      return { user, authToken: rows[0].auth_token };
    }

    const { rows } = await this.pool.query('SELECT auth_token FROM users WHERE id = $1', [id]);
    if (!rows[0]) {
      const user = await this.ensureUser(id, profile);
      const created = await this.pool.query('SELECT auth_token FROM users WHERE id = $1', [
        user.id,
      ]);
      return { user, authToken: created.rows[0].auth_token };
    }

    if (!rows[0].auth_token) {
      const freshToken = randomBytes(24).toString('hex');
      await this.pool.query('UPDATE users SET auth_token = $1 WHERE id = $2', [freshToken, id]);
      return { user: await this.getUser(id), authToken: freshToken };
    }

    if (!safeTokenEquals(providedToken, rows[0].auth_token)) {
      throw new Error('INVALID_SESSION_TOKEN');
    }

    return { user: await this.getUser(id), authToken: rows[0].auth_token };
  }

  async verifySessionToken(userId, providedToken) {
    if (!userId || !providedToken) return false;
    const { rows } = await this.pool.query('SELECT auth_token FROM users WHERE id = $1', [userId]);
    if (!rows[0] || !rows[0].auth_token) return false;
    return safeTokenEquals(providedToken, rows[0].auth_token);
  }

  async updateProfile(userId, { nickname, avatar, gender, region }) {
    const user = await this.ensureUser(userId);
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

    await this.pool.query(
      'UPDATE users SET nickname = $1, avatar = $2, gender = $3, region = $4 WHERE id = $5',
      [nextNickname, nextAvatar, nextGender, nextRegion, userId]
    );

    return this.getUser(userId);
  }

  async adjustCoins(userId, amount, type, meta = {}) {
    const delta = Math.trunc(Number(amount));
    if (!Number.isFinite(delta) || delta === 0) {
      throw new Error('Invalid coin amount');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT coins FROM users WHERE id = $1 FOR UPDATE', [
        userId,
      ]);
      if (!rows[0]) throw new Error('User not found');
      const nextCoins = rows[0].coins + delta;
      if (nextCoins < 0) throw new Error('INSUFFICIENT_COINS');

      await client.query('UPDATE users SET coins = $1 WHERE id = $2', [nextCoins, userId]);
      await this.#logTx(client, userId, type, delta, meta);
      await client.query('COMMIT');
      return this.getUser(userId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async claimDailyReward(userId) {
    const user = await this.ensureUser(userId);
    const now = Date.now();
    const cooldownMs = 24 * 60 * 60 * 1000;
    if (now - user.lastDailyClaim < cooldownMs) {
      const remainingMs = cooldownMs - (now - user.lastDailyClaim);
      return { claimed: false, remainingMs, user };
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'UPDATE users SET coins = coins + $1, last_daily_claim = $2 WHERE id = $3',
        [ECONOMY_COSTS.DAILY_REWARD_COINS, now, userId]
      );
      await this.#logTx(client, userId, 'daily_reward', ECONOMY_COSTS.DAILY_REWARD_COINS, {});
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return {
      claimed: true,
      reward: ECONOMY_COSTS.DAILY_REWARD_COINS,
      user: await this.getUser(userId),
    };
  }

  async claimAdReward(userId) {
    const user = await this.ensureUser(userId);
    const now = Date.now();
    const cooldownMs = 5 * 60 * 1000; // 5 minutes between ad rewards
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const maxPerDay = 4;

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT coins FROM users WHERE id = $1 FOR UPDATE', [userId]);

      const { rows } = await client.query(
        "SELECT created_at FROM transactions WHERE user_id = $1 AND type = 'ad_reward' AND created_at > $2 ORDER BY created_at DESC",
        [userId, dayAgo]
      );

      if (rows.length >= maxPerDay) {
        await client.query('ROLLBACK');
        return { claimed: false, reason: 'DAILY_LIMIT', user };
      }

      const lastTime = rows[0] ? Number(rows[0].created_at) : 0;
      if (lastTime && now - lastTime < cooldownMs) {
        const remainingMs = cooldownMs - (now - lastTime);
        await client.query('ROLLBACK');
        return { claimed: false, reason: 'COOLDOWN', remainingMs, user };
      }

      await client.query('UPDATE users SET coins = coins + $1 WHERE id = $2', [
        ECONOMY_COSTS.AD_REWARD_COINS,
        userId,
      ]);
      await this.#logTx(client, userId, 'ad_reward', ECONOMY_COSTS.AD_REWARD_COINS, {
        source: 'rewarded_ad_slot',
      });
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return {
      claimed: true,
      reward: ECONOMY_COSTS.AD_REWARD_COINS,
      user: await this.getUser(userId),
    };
  }

  async activatePro(userId) {
    const user = await this.ensureUser(userId);
    const now = Date.now();
    const expiresAt = now + 30 * 24 * 60 * 60 * 1000;

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const bonus = user.isPro ? 0 : PRO_PLAN.monthlyBonusCoins;
      await client.query(
        'UPDATE users SET is_pro = 1, pro_expires_at = $1, coins = coins + $2 WHERE id = $3',
        [expiresAt, bonus, userId]
      );
      if (bonus > 0) {
        await this.#logTx(client, userId, 'pro_upgrade', bonus, { plan: PRO_PLAN.id });
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return this.getUser(userId);
  }

  async sendGift(senderId, recipientId, giftId) {
    const gift = GIFTS.find((g) => g.id === giftId);
    if (!gift) throw new Error('Invalid gift');

    const creatorShare = Math.max(1, Math.floor(gift.cost * 0.7));
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT coins FROM users WHERE id = $1 FOR UPDATE', [
        senderId,
      ]);
      if (!rows[0]) throw new Error('Sender not found');
      if (rows[0].coins < gift.cost) throw new Error('INSUFFICIENT_COINS');

      await client.query('UPDATE users SET coins = coins - $1 WHERE id = $2', [
        gift.cost,
        senderId,
      ]);
      await this.#logTx(client, senderId, 'gift_sent', -gift.cost, { giftId, recipientId });

      if (recipientId && recipientId !== senderId) {
        const rec = await client.query('SELECT id FROM users WHERE id = $1', [recipientId]);
        if (rec.rows[0]) {
          await client.query('UPDATE users SET coins = coins + $1 WHERE id = $2', [
            creatorShare,
            recipientId,
          ]);
          await this.#logTx(client, recipientId, 'gift_received', creatorShare, {
            giftId,
            senderId,
          });
        }
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return {
      gift,
      creatorShare,
      sender: await this.getUser(senderId),
      recipient: recipientId ? await this.getUser(recipientId) : null,
    };
  }

  async getTransactions(userId, limit = 20) {
    const { rows } = await this.pool.query(
      'SELECT * FROM transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
      [userId, limit]
    );
    return rows.map((row) => ({
      ...row,
      created_at: Number(row.created_at),
      meta: row.meta ? JSON.parse(row.meta) : {},
    }));
  }

  async listRooms(userId) {
    const { rows: rooms } = await this.pool.query(
      'SELECT * FROM rooms ORDER BY entry_coins ASC, created_at DESC'
    );
    const accessRows = userId
      ? (await this.pool.query('SELECT room_id FROM room_access WHERE user_id = $1', [userId])).rows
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
      createdAt: Number(r.created_at),
    }));
  }

  async getUnlockedFeatures(userId) {
    if (!userId) return [];
    const { rows } = await this.pool.query(
      "SELECT room_id FROM room_access WHERE user_id = $1 AND room_id LIKE 'feat:%'",
      [userId]
    );
    return rows.map((r) => r.room_id.slice(5));
  }

  async unlockFeature(userId, featureKey, cost = 0, txType = 'feature_unlock') {
    const user = await this.ensureUser(userId);
    const key = `feat:${String(featureKey || '').trim()}`;
    const existing = await this.pool.query(
      'SELECT 1 FROM room_access WHERE room_id = $1 AND user_id = $2',
      [key, userId]
    );

    if (existing.rows[0] || user.isPro || cost <= 0) {
      if (!existing.rows[0] && cost <= 0) {
        await this.pool.query(
          'INSERT INTO room_access (room_id, user_id, granted_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [key, userId, Date.now()]
        );
      }
      return { unlocked: true, user, features: await this.getUnlockedFeatures(userId) };
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const fresh = await client.query('SELECT coins FROM users WHERE id = $1 FOR UPDATE', [userId]);
      if (!fresh.rows[0] || fresh.rows[0].coins < cost) throw new Error('INSUFFICIENT_COINS');

      await client.query('UPDATE users SET coins = coins - $1 WHERE id = $2', [cost, userId]);
      await this.#logTx(client, userId, txType, -cost, { featureKey });
      await client.query(
        'INSERT INTO room_access (room_id, user_id, granted_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [key, userId, Date.now()]
      );
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return {
      unlocked: true,
      user: await this.getUser(userId),
      features: await this.getUnlockedFeatures(userId),
    };
  }

  async createRoom({
    hostId,
    title,
    topic,
    description = '',
    entryCoins = 0,
    isPrivate = false,
    passcode = null,
    maxMembers = 35,
  }) {
    const host = await this.ensureUser(hostId);
    const id = `room_${randomUUID().slice(0, 8)}`;
    const cleanTitle = String(title || '').trim().slice(0, 48);
    if (!cleanTitle) throw new Error('Room title is required');

    const cleanTopic = String(topic || 'study').trim().slice(0, 24);
    const cleanDesc = String(description || '').trim().slice(0, 140);
    const fee = Math.max(0, Math.min(500, Math.trunc(Number(entryCoins) || 0)));
    const cleanPass = passcode ? String(passcode).trim().slice(0, 20) : null;
    const cap = Math.max(2, Math.min(100, Math.trunc(Number(maxMembers) || 35)));
    const now = Date.now();

    await this.pool.query(
      `INSERT INTO rooms (id, title, topic, description, host_id, host_name, entry_coins, is_private, passcode, max_members, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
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
        now,
      ]
    );

    await this.pool.query(
      'INSERT INTO room_access (room_id, user_id, granted_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [id, host.id, now]
    );

    const list = await this.listRooms(host.id);
    return list.find((r) => r.id === id);
  }

  async unlockRoom(roomId, userId, passcodeAttempt = '') {
    const { rows } = await this.pool.query('SELECT * FROM rooms WHERE id = $1', [roomId]);
    const room = rows[0];
    if (!room) throw new Error('Room not found');
    const user = await this.ensureUser(userId);

    const existing = await this.pool.query(
      'SELECT 1 FROM room_access WHERE room_id = $1 AND user_id = $2',
      [roomId, userId]
    );

    if (existing.rows[0] || room.host_id === userId) {
      return { unlocked: true, user };
    }

    if (room.passcode && room.passcode !== String(passcodeAttempt || '').trim()) {
      throw new Error('INVALID_PASSCODE');
    }

    const now = Date.now();
    if (room.entry_coins > 0) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const fresh = await client.query('SELECT coins FROM users WHERE id = $1 FOR UPDATE', [
          userId,
        ]);
        if (fresh.rows[0].coins < room.entry_coins) throw new Error('INSUFFICIENT_COINS');

        await client.query('UPDATE users SET coins = coins - $1 WHERE id = $2', [
          room.entry_coins,
          userId,
        ]);
        await this.#logTx(client, userId, 'room_entry', -room.entry_coins, {
          roomId,
          title: room.title,
        });

        if (room.host_id !== 'system') {
          const hostPayout = Math.max(1, Math.floor(room.entry_coins * 0.8));
          await client.query('UPDATE users SET coins = coins + $1 WHERE id = $2', [
            hostPayout,
            room.host_id,
          ]);
          await this.#logTx(client, room.host_id, 'room_payout', hostPayout, {
            roomId,
            fromUserId: userId,
          });
        }

        await client.query(
          'INSERT INTO room_access (room_id, user_id, granted_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [roomId, userId, now]
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      await this.pool.query(
        'INSERT INTO room_access (room_id, user_id, granted_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [roomId, userId, now]
      );
    }

    return { unlocked: true, user: await this.getUser(userId) };
  }

  async addMutualFriends(userA, userB) {
    if (!userA || !userB || userA === userB) return;
    const now = Date.now();
    await this.pool.query(
      'INSERT INTO friends (user_id, friend_id, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [userA, userB, now]
    );
    await this.pool.query(
      'INSERT INTO friends (user_id, friend_id, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [userB, userA, now]
    );
  }

  async getFriends(userId) {
    const { rows } = await this.pool.query(
      `SELECT u.id, u.nickname, u.avatar, u.region, u.is_pro, f.created_at AS connected_at
       FROM friends f
       JOIN users u ON u.id = f.friend_id
       WHERE f.user_id = $1
       ORDER BY f.created_at DESC`,
      [userId]
    );
    return rows.map((r) => ({
      id: r.id,
      nickname: r.nickname,
      avatar: r.avatar,
      region: r.region,
      isPro: Boolean(r.is_pro),
      connectedAt: Number(r.connected_at),
    }));
  }

  async saveDirectMessage(fromId, toId, text) {
    const id = randomUUID();
    const now = Date.now();
    const clean = String(text || '').trim().slice(0, 600);
    if (!clean) throw new Error('Empty message');
    await this.pool.query(
      'INSERT INTO direct_messages (id, from_id, to_id, text, created_at) VALUES ($1, $2, $3, $4, $5)',
      [id, fromId, toId, clean, now]
    );
    return { id, fromId, toId, text: clean, createdAt: now };
  }

  async getDirectMessages(userA, userB, limit = 50) {
    const { rows } = await this.pool.query(
      `SELECT * FROM direct_messages
       WHERE (from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1)
       ORDER BY created_at ASC
       LIMIT $3`,
      [userA, userB, limit]
    );
    return rows.map((r) => ({
      id: r.id,
      fromId: r.from_id,
      toId: r.to_id,
      text: r.text,
      createdAt: Number(r.created_at),
    }));
  }

  async fileReport(reporterId, reportedId, reason = 'inappropriate') {
    const id = randomUUID();
    const now = Date.now();
    await this.pool.query(
      'INSERT INTO reports (id, reporter_id, reported_id, reason, created_at) VALUES ($1, $2, $3, $4, $5)',
      [id, reporterId, reportedId, String(reason).slice(0, 120), now]
    );
    await this.blockUser(reporterId, reportedId);
    await this.pool.query('UPDATE users SET report_count = report_count + 1 WHERE id = $1', [
      reportedId,
    ]);
    const { rows } = await this.pool.query('SELECT report_count FROM users WHERE id = $1', [
      reportedId,
    ]);
    if (rows[0] && rows[0].report_count >= 5) {
      await this.pool.query('UPDATE users SET is_banned = 1 WHERE id = $1', [reportedId]);
    }
    return { reportId: id, totalReports: rows[0]?.report_count ?? 1 };
  }

  async blockUser(blockerId, blockedId) {
    if (!blockerId || !blockedId || blockerId === blockedId) return;
    await this.pool.query(
      'INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [blockerId, blockedId, Date.now()]
    );
  }

  async getBlockedIds(userId) {
    if (!userId) return [];
    const { rows } = await this.pool.query(
      'SELECT blocked_id FROM blocks WHERE blocker_id = $1',
      [userId]
    );
    return rows.map((r) => r.blocked_id);
  }

  async applyReferral(userId, rawCode) {
    const cleanCode = String(rawCode || '').trim().toUpperCase();
    if (!cleanCode) throw new Error('Referral code is required');

    const user = await this.ensureUser(userId);
    if (user.referredBy) throw new Error('REFERRAL_ALREADY_USED');

    const { rows } = await this.pool.query(
      'SELECT id, nickname FROM users WHERE UPPER(referral_code) = $1',
      [cleanCode]
    );
    const referrer = rows[0];
    if (!referrer) throw new Error('INVALID_REFERRAL_CODE');
    if (referrer.id === userId) throw new Error('CANNOT_REFER_SELF');

    const now = Date.now();
    const rewardNew = ECONOMY_COSTS.REFERRAL_REWARD_NEW_USER;
    const rewardRef = ECONOMY_COSTS.REFERRAL_REWARD_REFERRER;

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const dup = await client.query('SELECT 1 FROM referrals WHERE referred_id = $1', [userId]);
      if (dup.rows[0]) throw new Error('REFERRAL_ALREADY_USED');

      await client.query(
        'INSERT INTO referrals (id, referrer_id, referred_id, reward_coins, created_at) VALUES ($1, $2, $3, $4, $5)',
        [randomUUID(), referrer.id, userId, rewardRef, now]
      );
      await client.query('UPDATE users SET referred_by = $1, coins = coins + $2 WHERE id = $3', [
        referrer.id,
        rewardNew,
        userId,
      ]);
      await this.#logTx(client, userId, 'referral_bonus', rewardNew, {
        referrerId: referrer.id,
        code: cleanCode,
      });

      await client.query('UPDATE users SET coins = coins + $1 WHERE id = $2', [
        rewardRef,
        referrer.id,
      ]);
      await this.#logTx(client, referrer.id, 'referral_reward', rewardRef, {
        referredId: userId,
        code: cleanCode,
      });
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return {
      applied: true,
      rewardNewUser: rewardNew,
      rewardReferrer: rewardRef,
      referrerId: referrer.id,
      referrerName: referrer.nickname,
      user: await this.getUser(userId),
      referrer: await this.getUser(referrer.id),
    };
  }

  async getReferralStats(userId) {
    const user = await this.ensureUser(userId);
    const { rows } = await this.pool.query(
      'SELECT COUNT(*)::int AS count, COALESCE(SUM(reward_coins), 0)::int AS earned FROM referrals WHERE referrer_id = $1',
      [userId]
    );
    return {
      referralCode: user.referralCode,
      referredBy: user.referredBy,
      referredCount: rows[0]?.count || 0,
      totalEarned: rows[0]?.earned || 0,
      rewardPerInvite: ECONOMY_COSTS.REFERRAL_REWARD_REFERRER,
      friendWelcomeBonus: ECONOMY_COSTS.REFERRAL_REWARD_NEW_USER,
    };
  }

  async submitFeedback({ userId = null, rating = 5, category = 'general', message }) {
    const cleanMsg = String(message || '').trim().slice(0, 800);
    if (!cleanMsg) throw new Error('Feedback message is required');
    const cleanRating = Math.max(1, Math.min(5, Math.trunc(Number(rating) || 5)));
    const cleanCat = ['general', 'feature', 'ui', 'bug'].includes(category) ? category : 'general';
    const id = randomUUID();
    const now = Date.now();

    await this.pool.query(
      'INSERT INTO feedbacks (id, user_id, rating, category, message, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [id, userId || null, cleanRating, cleanCat, cleanMsg, now]
    );

    return { id, userId, rating: cleanRating, category: cleanCat, message: cleanMsg, createdAt: now };
  }

  async deleteUserData(userId) {
    if (!userId) return { deleted: false };
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM direct_messages WHERE from_id = $1 OR to_id = $1', [userId]);
      await client.query('DELETE FROM friends WHERE user_id = $1 OR friend_id = $1', [userId]);
      await client.query('DELETE FROM blocks WHERE blocker_id = $1 OR blocked_id = $1', [userId]);
      await client.query('DELETE FROM room_access WHERE user_id = $1', [userId]);
      await client.query('DELETE FROM transactions WHERE user_id = $1', [userId]);
      await client.query('DELETE FROM referrals WHERE referrer_id = $1 OR referred_id = $1', [userId]);
      await client.query('DELETE FROM feedbacks WHERE user_id = $1', [userId]);
      await client.query('DELETE FROM reports WHERE reporter_id = $1', [userId]);
      await client.query('DELETE FROM users WHERE id = $1', [userId]);
      await client.query('COMMIT');
      return { deleted: true };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  #generateReferralCode() {
    return `VIBE${randomUUID().replace(/-/g, '').slice(0, 5).toUpperCase()}`;
  }

  async #logTx(executor, userId, type, amount, meta) {
    await executor.query(
      'INSERT INTO transactions (id, user_id, type, amount, meta, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
      [randomUUID(), userId, type, amount, JSON.stringify(meta || {}), Date.now()]
    );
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
      proExpiresAt: row.pro_expires_at ? Number(row.pro_expires_at) : null,
      lastDailyClaim: Number(row.last_daily_claim || 0),
      reportCount: row.report_count,
      isBanned: Boolean(row.is_banned),
      referralCode: row.referral_code,
      referredBy: row.referred_by,
      createdAt: Number(row.created_at),
    };
  }
}
