import { randomUUID } from 'node:crypto';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import { Server } from 'socket.io';
import {
  AI_PERSONAS,
  COIN_PACKS,
  DEFAULT_AVATARS,
  ECONOMY_COSTS,
  GIFTS,
  LANGUAGES,
  PRO_PLAN,
  REGIONS,
  ROOM_CATEGORIES,
  VIBE_STATIONS,
} from './catalog.js';
import { generateAiReply } from './aiEngine.js';
import { createStore } from './db.js';
import { Matchmaker } from './matchmaker.js';
import { registerSocketHandlers } from './sockets.js';
import { translateMessage } from './translate.js';
import { startKeepAwake } from './keepAwake.js';
import { createRateLimiter, securityHeadersMiddleware } from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function createApp({ dbPath, databaseUrl } = {}) {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  const store = await createStore({ dbPath, databaseUrl });
  const matchmaker = new Matchmaker();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  app.use(cors());
  app.use(express.json({ limit: '32kb' }));

  const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 180 });
  const strictLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 30,
    message: 'Rate limit exceeded. Please wait a minute.',
  });
  app.use('/api', apiLimiter);

  async function requireSession(req, res, targetUserId) {
    const token = req.headers['x-session-token'];
    const ok = await store.verifySessionToken(targetUserId, token);
    if (!ok) {
      res.status(401).json({ error: 'Unauthorized session. Please refresh the page.' });
      return false;
    }
    return true;
  }

  app.get('/robots.txt', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const lastmod = new Date().toISOString().split('T')[0];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        `  <url>\n` +
        `    <loc>${baseUrl}/</loc>\n` +
        `    <lastmod>${lastmod}</lastmod>\n` +
        `    <changefreq>daily</changefreq>\n` +
        `    <priority>1.0</priority>\n` +
        `  </url>\n` +
        `</urlset>\n`
    );
  });

  app.get('/api/health', (_, res) => {
    res.json({
      ok: true,
      onlineUsers: io.engine.clientsCount,
      ...matchmaker.getStats(),
    });
  });

  app.get('/api/catalog', (_, res) => {
    res.json({
      gifts: GIFTS,
      coinPacks: COIN_PACKS,
      proPlan: PRO_PLAN,
      costs: ECONOMY_COSTS,
      avatars: DEFAULT_AVATARS,
      regions: REGIONS,
      languages: LANGUAGES,
      vibeStations: VIBE_STATIONS,
      roomCategories: ROOM_CATEGORIES,
      aiPersonas: AI_PERSONAS,
      paymentsEnabled: process.env.ALLOW_PREVIEW_PURCHASES === 'true',
    });
  });

  app.get('/api/ai/personas', async (req, res) => {
    const userId = String(req.query.userId || '').trim();
    const features = userId ? await store.getUnlockedFeatures(userId) : [];
    const user = userId ? await store.getUser(userId) : null;
    const isPro = Boolean(user?.isPro);
    const unlockedSet = new Set(features);

    res.json({
      personas: AI_PERSONAS.map((p) => ({
        ...p,
        unlocked: p.isFree || isPro || unlockedSet.has(p.id),
      })),
      voiceCost: ECONOMY_COSTS.AI_VOICE_UNLOCK,
      voiceUnlocked: isPro || unlockedSet.has('ai_voice'),
    });
  });

  app.post('/api/ai/unlock', async (req, res) => {
    try {
      const { userId, featureKey } = req.body || {};
      if (!userId || !featureKey) {
        return res.status(400).json({ error: 'userId and featureKey are required' });
      }
      if (!(await requireSession(req, res, userId))) return;

      let cost = 0;
      let txType = 'ai_unlock';
      if (featureKey === 'ai_voice') {
        cost = ECONOMY_COSTS.AI_VOICE_UNLOCK;
        txType = 'ai_voice_unlock';
      } else {
        const persona = AI_PERSONAS.find((p) => p.id === featureKey);
        if (!persona) return res.status(404).json({ error: 'AI persona not found' });
        cost = persona.entryCoins;
        txType = 'ai_persona_unlock';
      }

      const result = await store.unlockFeature(userId, featureKey, cost, txType);
      res.json(result);
    } catch (err) {
      res.status(err.message === 'INSUFFICIENT_COINS' ? 402 : 400).json({ error: err.message });
    }
  });

  app.post('/api/ai/chat', strictLimiter, async (req, res) => {
    try {
      const { userId, personaId, message, history = [], topic } = req.body || {};
      const persona = AI_PERSONAS.find((p) => p.id === personaId);
      if (!persona) return res.status(404).json({ error: 'AI companion not found' });
      if (!message || !String(message).trim()) {
        return res.status(400).json({ error: 'Message is required' });
      }

      let user = null;
      if (userId) {
        if (!(await requireSession(req, res, userId))) return;
        user = await store.getUser(userId);
      }

      if (!persona.isFree) {
        if (!user) {
          return res.status(401).json({ error: 'Session required for VIP AI companions.' });
        }
        const features = await store.getUnlockedFeatures(user.id);
        if (!user.isPro && !features.includes(persona.id)) {
          return res.status(402).json({ error: 'UNLOCK_REQUIRED', requiredCoins: persona.entryCoins });
        }
      }

      const reply = await generateAiReply({
        persona,
        message,
        history,
        topic: topic || persona.defaultTopic,
        userName: user?.nickname || 'Friend',
      });

      res.json({
        ok: true,
        reply: {
          id: randomUUID(),
          sender: 'ai',
          personaId: persona.id,
          senderName: persona.name,
          text: reply.text,
          engine: reply.engine,
          createdAt: Date.now(),
        },
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/translate', strictLimiter, async (req, res) => {
    try {
      const { text, targetLang = 'en', sourceLang = 'auto' } = req.body || {};
      if (!text || !String(text).trim()) {
        return res.status(400).json({ error: 'Text is required' });
      }
      const result = await translateMessage(text, targetLang, sourceLang);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/session', strictLimiter, async (req, res) => {
    try {
      const token = req.headers['x-session-token'] || req.body?.authToken;
      const { user, authToken } = await store.authenticateUser(
        req.body?.userId,
        token,
        req.body || {}
      );
      res.json({ user, authToken });
    } catch (err) {
      const status = err.message === 'INVALID_SESSION_TOKEN' ? 401 : 400;
      res.status(status).json({ error: err.message });
    }
  });

  app.put('/api/users/:id/profile', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      const user = await store.updateProfile(req.params.id, req.body || {});
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/users/:id/transactions', async (req, res) => {
    if (!(await requireSession(req, res, req.params.id))) return;
    const transactions = await store.getTransactions(req.params.id);
    res.json({ transactions });
  });

  app.post('/api/users/:id/daily-reward', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      const result = await store.claimDailyReward(req.params.id);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/users/:id/ad-reward', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      const result = await store.claimAdReward(req.params.id);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/users/:id/purchase-coins', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      if (process.env.ALLOW_PREVIEW_PURCHASES !== 'true') {
        return res.status(402).json({
          error:
            'Online checkout (UPI / Razorpay) is launching soon! Earn free coins via Daily Streak (+35), Referrals (+75), and Rewarded Ads.',
        });
      }
      const pack = COIN_PACKS.find((p) => p.id === req.body?.packId);
      if (!pack) return res.status(404).json({ error: 'Coin pack not found' });

      const user = await store.adjustCoins(req.params.id, pack.coins, 'purchase', {
        packId: pack.id,
        provider: req.body?.provider || 'checkout_preview',
      });
      res.json({ user, pack });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/users/:id/activate-pro', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      if (process.env.ALLOW_PREVIEW_PURCHASES !== 'true') {
        return res.status(402).json({
          error: 'Pro online checkout (UPI / Razorpay / Card) is launching soon!',
        });
      }
      const user = await store.activatePro(req.params.id);
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/users/:id/referrals', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      const stats = await store.getReferralStats(req.params.id);
      res.json(stats);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/users/:id/apply-referral', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      const result = await store.applyReferral(req.params.id, req.body?.code);
      if (result.referrer) {
        io.emit('user:updated_hint', { userId: result.referrer.id });
      }
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/rooms', async (req, res) => {
    const rooms = await store.listRooms(req.query.userId);
    res.json({ rooms });
  });

  app.post('/api/rooms', strictLimiter, async (req, res) => {
    try {
      if (req.body?.hostId && !(await requireSession(req, res, req.body.hostId))) return;
      const room = await store.createRoom(req.body || {});
      io.emit('rooms:created', room);
      res.status(201).json({ room });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/users/:id/friends', async (req, res) => {
    if (!(await requireSession(req, res, req.params.id))) return;
    const friends = await store.getFriends(req.params.id);
    res.json({ friends });
  });

  app.get('/api/dm/:userId/:friendId', async (req, res) => {
    if (!(await requireSession(req, res, req.params.userId))) return;
    const messages = await store.getDirectMessages(req.params.userId, req.params.friendId);
    res.json({ messages });
  });

  app.delete('/api/users/:id', async (req, res) => {
    try {
      if (!(await requireSession(req, res, req.params.id))) return;
      const result = await store.deleteUserData(req.params.id);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/feedback', strictLimiter, async (req, res) => {
    try {
      const feedback = await store.submitFeedback(req.body || {});
      res.status(201).json({ ok: true, feedback });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  const distDir = path.resolve(__dirname, '../client/dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  registerSocketHandlers(io, store, matchmaker);

  return { app, server, io, store, matchmaker };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  for (const envName of ['.env', '.env.local']) {
    const envPath = path.resolve(__dirname, '..', envName);
    if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
      process.loadEnvFile(envPath);
    }
  }
  const port = Number(process.env.PORT) || 3001;
  const { server } = await createApp({ dbPath: undefined, databaseUrl: process.env.DATABASE_URL });
  server.listen(port, () => {
    console.log(`VibeMatch server listening on http://localhost:${port}`);
    startKeepAwake();
  });
}
