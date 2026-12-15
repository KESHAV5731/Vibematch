import { randomUUID } from 'node:crypto';
import { ECONOMY_COSTS, ICEBREAKERS } from './catalog.js';
import { createSocketRateChecker } from './security.js';

export function registerSocketHandlers(io, store, matchmaker) {
  const userSockets = new Map(); // userId -> Set<socketId>
  const socketUsers = new Map(); // socketId -> userId
  const recentSkips = new Map(); // userId -> Set<partnerUserId>
  const roomMembers = new Map(); // roomId -> Set<socketId>
  const roomMediaState = new Map(); // roomId -> latest media sync state
  const socketAliases = new Map(); // socketId -> { nickname, avatar } when Anonymous Mode is active
  const rateChecker = createSocketRateChecker();

  function getMatchIdentity(socketId, user) {
    const alias = socketAliases.get(socketId);
    if (alias) return alias;
    return {
      nickname: user?.nickname || 'Stranger',
      avatar: user?.avatar || '⚡',
    };
  }

  function getRoomCounts() {
    const counts = {};
    for (const [roomId, members] of roomMembers.entries()) {
      counts[roomId] = members.size;
    }
    return counts;
  }

  function broadcastPresence() {
    io.emit('stats:update', {
      onlineUsers: io.engine.clientsCount,
      ...matchmaker.getStats(),
      roomCounts: getRoomCounts(),
    });
  }

  function emitToUser(userId, event, payload) {
    const sockets = userSockets.get(userId);
    if (!sockets) return;
    for (const sid of sockets) {
      io.to(sid).emit(event, payload);
    }
  }

  function sanitizeText(text) {
    return String(text || '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim()
      .slice(0, 600);
  }

  function leaveCurrentRoom(socket, activeRoomIdRef) {
    const roomId = activeRoomIdRef.current;
    if (!roomId) return;
    socket.leave(roomId);
    const set = roomMembers.get(roomId);
    if (set) {
      set.delete(socket.id);
      if (set.size === 0) roomMembers.delete(roomId);
    }
    activeRoomIdRef.current = null;
  }

  io.on('connection', (socket) => {
    const activeRoomIdRef = { current: null };

    socket.on('auth:hello', async (payload = {}, ack) => {
      try {
        const existed = Boolean(payload.userId && (await store.getUser(payload.userId)));
        const { user, authToken } = await store.authenticateUser(
          payload.userId,
          payload.authToken,
          payload
        );
        if (user.isBanned) {
          ack?.({ ok: false, error: 'Account restricted due to community reports.' });
          return;
        }
        socketUsers.set(socket.id, user.id);
        if (!userSockets.has(user.id)) userSockets.set(user.id, new Set());
        userSockets.get(user.id).add(socket.id);

        let referralApplied = false;
        if (!existed && user.referredBy) {
          referralApplied = true;
          const referrer = await store.getUser(user.referredBy);
          if (referrer) {
            emitToUser(referrer.id, 'user:updated', referrer);
            emitToUser(referrer.id, 'referral:rewarded', {
              friendName: user.nickname,
              rewardCoins: ECONOMY_COSTS.REFERRAL_REWARD_REFERRER,
            });
          }
        }

        ack?.({
          ok: true,
          user,
          authToken,
          referralApplied,
          stats: {
            onlineUsers: io.engine.clientsCount,
            ...matchmaker.getStats(),
            roomCounts: getRoomCounts(),
          },
        });
        broadcastPresence();
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('queue:join', async (payload = {}, ack) => {
      if (!rateChecker.allow(socket.id, 'queue', 12, 30_000)) {
        ack?.({ ok: false, error: 'Searching too fast — please wait a few seconds.' });
        return;
      }
      const userId = socketUsers.get(socket.id);
      if (!userId) {
        ack?.({ ok: false, error: 'Not authenticated' });
        return;
      }
      const user = await store.getUser(userId);
      if (!user || user.isBanned) {
        ack?.({ ok: false, error: 'User unavailable' });
        return;
      }

      const existingPair = matchmaker.leavePair(socket.id);
      if (existingPair) {
        socket.leave(existingPair.roomId);
        io.to(existingPair.partnerSocketId).emit('match:ended', { reason: 'partner_skipped' });
      }
      leaveCurrentRoom(socket, activeRoomIdRef);

      const wantGender = payload.wantGender || 'any';
      const wantRegion = payload.wantRegion || 'Global';
      const wantsPaidGenderFilter = wantGender !== 'any';
      const wantsBoost = Boolean(payload.useBoost);

      let freshUser = user;
      try {
        if (wantsPaidGenderFilter && !freshUser.isPro) {
          freshUser = await store.adjustCoins(user.id, -ECONOMY_COSTS.VIP_FILTER_SESSION, 'vip_filter', {
            wantGender,
            wantRegion,
          });
        }
        if (wantsBoost && !freshUser.isPro) {
          freshUser = await store.adjustCoins(freshUser.id, -ECONOMY_COSTS.BOOST_QUEUE, 'boost', {
            mode: payload.mode,
          });
        }
      } catch (err) {
        ack?.({
          ok: false,
          error:
            err.message === 'INSUFFICIENT_COINS'
              ? 'Not enough coins for VIP Filter or Boost.'
              : err.message,
        });
        return;
      }

      emitToUser(freshUser.id, 'user:updated', freshUser);

      if (payload.anonymous) {
        socketAliases.set(socket.id, {
          nickname: `Anonymous #${freshUser.id.slice(-4).toUpperCase()}`,
          avatar: '🎭',
        });
      } else {
        socketAliases.delete(socket.id);
      }

      const matchIdentity = getMatchIdentity(socket.id, freshUser);
      const avoidSet = new Set(recentSkips.get(freshUser.id) || []);
      const persistentBlocks = await store.getBlockedIds(freshUser.id);
      for (const bId of persistentBlocks) avoidSet.add(bId);
      const result = matchmaker.enqueue({
        socketId: socket.id,
        userId: freshUser.id,
        nickname: matchIdentity.nickname,
        avatar: matchIdentity.avatar,
        mode: payload.mode || 'text',
        interests: Array.isArray(payload.interests) ? payload.interests : [],
        gender: freshUser.gender,
        region: freshUser.region,
        wantGender,
        wantRegion,
        isBoosted: wantsBoost || freshUser.isPro,
        isPro: freshUser.isPro,
        blockedUserIds: avoidSet,
      });

      if (result.matched) {
        const sockA = io.sockets.sockets.get(result.a.socketId);
        const sockB = io.sockets.sockets.get(result.b.socketId);
        sockA?.join(result.roomId);
        sockB?.join(result.roomId);

        io.to(result.a.socketId).emit('match:found', {
          roomId: result.roomId,
          mode: result.a.mode,
          isInitiator: result.initiatorSocketId === result.a.socketId,
          sharedInterests: result.sharedInterests,
          partner: {
            id: result.b.userId,
            nickname: result.b.nickname,
            avatar: result.b.avatar,
            region: result.b.region,
            isPro: result.b.isPro,
          },
        });

        io.to(result.b.socketId).emit('match:found', {
          roomId: result.roomId,
          mode: result.b.mode,
          isInitiator: result.initiatorSocketId === result.b.socketId,
          sharedInterests: result.sharedInterests,
          partner: {
            id: result.a.userId,
            nickname: result.a.nickname,
            avatar: result.a.avatar,
            region: result.a.region,
            isPro: result.a.isPro,
          },
        });
      }

      ack?.({ ok: true, matched: result.matched, user: freshUser });
      broadcastPresence();
    });

    socket.on('queue:leave', () => {
      socketAliases.delete(socket.id);
      matchmaker.removeFromQueue(socket.id);
      broadcastPresence();
    });

    socket.on('match:skip', (payload = {}) => {
      socketAliases.delete(socket.id);
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.leavePair(socket.id);
      if (pair) {
        if (payload.avoidRecent && userId && pair.partner?.userId) {
          if (!recentSkips.has(userId)) recentSkips.set(userId, new Set());
          const set = recentSkips.get(userId);
          set.add(pair.partner.userId);
          if (set.size > 3) {
            const first = set.values().next().value;
            set.delete(first);
          }
        }
        socket.leave(pair.roomId);
        const partnerSocket = io.sockets.sockets.get(pair.partnerSocketId);
        partnerSocket?.leave(pair.roomId);
        io.to(pair.partnerSocketId).emit('match:ended', { reason: 'partner_skipped' });
      }
      matchmaker.removeFromQueue(socket.id);
      broadcastPresence();
    });

    socket.on('chat:message', async ({ text } = {}) => {
      if (!rateChecker.allow(socket.id, 'chat', 15, 10_000)) return;
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.getPair(socket.id);
      const clean = sanitizeText(text);
      if (!userId || !pair || !clean) return;

      const user = await store.getUser(userId);
      const identity = getMatchIdentity(socket.id, user);
      io.to(pair.roomId).emit('chat:message', {
        id: randomUUID(),
        senderId: userId,
        senderName: identity.nickname,
        text: clean,
        createdAt: Date.now(),
      });
    });

    socket.on('chat:typing', ({ isTyping } = {}) => {
      const pair = matchmaker.getPair(socket.id);
      if (!pair) return;
      io.to(pair.partnerSocketId).emit('chat:typing', { isTyping: Boolean(isTyping) });
    });

    socket.on('chat:icebreaker', () => {
      if (!rateChecker.allow(socket.id, 'icebreaker', 5, 15_000)) return;
      const pair = matchmaker.getPair(socket.id);
      if (!pair) return;
      const pick = ICEBREAKERS[Math.floor(Math.random() * ICEBREAKERS.length)];
      io.to(pair.roomId).emit('chat:icebreaker', {
        id: randomUUID(),
        ...pick,
        createdAt: Date.now(),
      });
    });

    socket.on('chat:gift', async ({ giftId } = {}, ack) => {
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.getPair(socket.id);
      if (!userId || !pair) {
        ack?.({ ok: false, error: 'Active chat required to send gifts.' });
        return;
      }

      try {
        const result = await store.sendGift(userId, pair.partner.userId, giftId);
        emitToUser(userId, 'user:updated', result.sender);
        if (result.recipient) {
          emitToUser(result.recipient.id, 'user:updated', result.recipient);
        }

        const senderIdentity = getMatchIdentity(socket.id, result.sender);
        io.to(pair.roomId).emit('chat:gift', {
          id: randomUUID(),
          senderId: userId,
          senderName: senderIdentity.nickname,
          recipientId: pair.partner.userId,
          gift: result.gift,
          creatorShare: result.creatorShare,
          createdAt: Date.now(),
        });

        ack?.({ ok: true, user: result.sender });
      } catch (err) {
        ack?.({
          ok: false,
          error: err.message === 'INSUFFICIENT_COINS' ? 'Not enough coins!' : err.message,
        });
      }
    });

    // Mutual "Keep Connected" Friend Match
    socket.on('match:keep', async (_, ack) => {
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.getPair(socket.id);
      if (!userId || !pair) {
        ack?.({ ok: false });
        return;
      }

      pair.keepUserIds.add(userId);
      const partnerId = pair.partner.userId;

      if (pair.keepUserIds.has(partnerId)) {
        await store.addMutualFriends(userId, partnerId);
        io.to(pair.roomId).emit('match:kept', {
          mutual: true,
          message: 'Mutual Vibe Match! You are now connected in Friends.',
        });
      } else {
        const u = await store.getUser(userId);
        const identity = getMatchIdentity(socket.id, u);
        io.to(pair.partnerSocketId).emit('match:keep_request', {
          fromName: identity.nickname,
        });
      }
      ack?.({ ok: true, mutual: pair.keepUserIds.has(partnerId) });
    });

    // Vibe Sync (Mutual Listen & Watch Together)
    socket.on('vibesync:invite', async (_, ack) => {
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.getPair(socket.id);
      if (!userId || !pair) {
        ack?.({ ok: false });
        return;
      }

      if (!pair.vibeSyncAccepted) pair.vibeSyncAccepted = new Set();
      pair.vibeSyncAccepted.add(userId);
      const partnerId = pair.partner.userId;

      if (pair.vibeSyncAccepted.has(partnerId)) {
        io.to(pair.roomId).emit('vibesync:started', {
          unlocked: true,
          message: 'Vibe Sync unlocked! Pick a song, YouTube video, or watch party together.',
        });
      } else {
        const u = await store.getUser(userId);
        const identity = getMatchIdentity(socket.id, u);
        io.to(pair.partnerSocketId).emit('vibesync:invited', {
          fromName: identity.nickname,
        });
      }
      ack?.({ ok: true, started: pair.vibeSyncAccepted.has(partnerId) });
    });

    socket.on('vibesync:respond', async ({ accept } = {}) => {
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.getPair(socket.id);
      if (!userId || !pair) return;

      if (accept) {
        if (!pair.vibeSyncAccepted) pair.vibeSyncAccepted = new Set();
        pair.vibeSyncAccepted.add(userId);
        pair.vibeSyncAccepted.add(pair.partner.userId);
        io.to(pair.roomId).emit('vibesync:started', {
          unlocked: true,
          message: 'Vibe Sync unlocked! Listen to music or watch videos together.',
        });
      } else {
        pair.vibeSyncAccepted?.delete(pair.partner.userId);
        const u = await store.getUser(userId);
        const identity = getMatchIdentity(socket.id, u);
        io.to(pair.partnerSocketId).emit('vibesync:declined', {
          byName: identity.nickname,
        });
      }
    });

    socket.on('vibesync:state', async (payload = {}) => {
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.getPair(socket.id);
      if (!userId || !pair) return;

      const user = await store.getUser(userId);
      const identity = getMatchIdentity(socket.id, user);
      io.to(pair.roomId).emit('vibesync:state', {
        ...payload,
        senderId: userId,
        senderName: identity.nickname,
        sentAt: Date.now(),
      });
    });

    socket.on('vibesync:close', () => {
      const pair = matchmaker.getPair(socket.id);
      if (!pair) return;
      pair.vibeSyncAccepted?.clear();
      io.to(pair.roomId).emit('vibesync:closed');
    });

    // WebRTC Signaling relay (supports video, voice, and P2P watch-party screen share)
    socket.on('webrtc:signal', ({ type, data } = {}) => {
      const pair = matchmaker.getPair(socket.id);
      if (!pair) return;
      io.to(pair.partnerSocketId).emit('webrtc:signal', { type, data });
    });

    socket.on('match:block', async ({ blockedUserId } = {}, ack) => {
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.leavePair(socket.id);
      const targetId = pair?.partner?.userId || blockedUserId;
      if (!userId || !targetId) {
        ack?.({ ok: false });
        return;
      }

      await store.blockUser(userId, targetId);
      if (pair) {
        socket.leave(pair.roomId);
        const partnerSocket = io.sockets.sockets.get(pair.partnerSocketId);
        partnerSocket?.leave(pair.roomId);
        io.to(pair.partnerSocketId).emit('match:ended', { reason: 'partner_disconnected' });
      }
      ack?.({ ok: true });
      broadcastPresence();
    });

    socket.on('match:report', async ({ reason, reportedUserId } = {}, ack) => {
      const userId = socketUsers.get(socket.id);
      const pair = matchmaker.leavePair(socket.id);
      const targetId = pair?.partner?.userId || reportedUserId;
      if (!userId || !targetId) {
        ack?.({ ok: false });
        return;
      }

      await store.fileReport(userId, targetId, reason || 'inappropriate_behavior');
      if (pair) {
        socket.leave(pair.roomId);
        const partnerSocket = io.sockets.sockets.get(pair.partnerSocketId);
        partnerSocket?.leave(pair.roomId);
        io.to(pair.partnerSocketId).emit('match:ended', { reason: 'reported' });
      }

      ack?.({ ok: true });
      broadcastPresence();
    });

    // Student & Community Discussion Groups
    socket.on('room:join', async ({ roomId, passcode } = {}, ack) => {
      const userId = socketUsers.get(socket.id);
      if (!userId || !roomId) {
        ack?.({ ok: false, error: 'Missing room or user' });
        return;
      }

      try {
        const res = await store.unlockRoom(roomId, userId, passcode);
        emitToUser(userId, 'user:updated', res.user);

        if (activeRoomIdRef.current && activeRoomIdRef.current !== roomId) {
          leaveCurrentRoom(socket, activeRoomIdRef);
        }

        activeRoomIdRef.current = roomId;
        socket.join(roomId);
        if (!roomMembers.has(roomId)) roomMembers.set(roomId, new Set());
        roomMembers.get(roomId).add(socket.id);

        const user = res.user;
        io.to(roomId).emit('room:system', {
          id: randomUUID(),
          roomId,
          text: `${user.avatar} ${user.nickname} joined the group`,
          createdAt: Date.now(),
        });

        ack?.({
          ok: true,
          user,
          mediaState: roomMediaState.get(roomId) || null,
          memberCount: roomMembers.get(roomId)?.size || 1,
        });
        broadcastPresence();
      } catch (err) {
        ack?.({ ok: false, error: err.message });
      }
    });

    socket.on('room:leave', ({ roomId } = {}) => {
      if (!roomId || activeRoomIdRef.current === roomId) {
        leaveCurrentRoom(socket, activeRoomIdRef);
        broadcastPresence();
      }
    });

    socket.on('room:message', async ({ roomId, text } = {}) => {
      if (!rateChecker.allow(socket.id, 'room_chat', 15, 10_000)) return;
      const userId = socketUsers.get(socket.id);
      const clean = sanitizeText(text);
      if (!userId || !roomId || !clean) return;
      const user = await store.getUser(userId);
      io.to(roomId).emit('room:message', {
        id: randomUUID(),
        roomId,
        senderId: userId,
        senderName: user?.nickname || 'Guest',
        senderAvatar: user?.avatar || '⚡',
        isPro: Boolean(user?.isPro),
        text: clean,
        createdAt: Date.now(),
      });
    });

    socket.on('room:vibesync', async ({ roomId, ...mediaPayload } = {}) => {
      const userId = socketUsers.get(socket.id);
      if (!userId || !roomId) return;
      const user = await store.getUser(userId);
      const state = {
        ...mediaPayload,
        roomId,
        senderId: userId,
        senderName: user?.nickname || 'Host',
        sentAt: Date.now(),
      };
      roomMediaState.set(roomId, state);
      io.to(roomId).emit('room:vibesync', state);
    });

    // Direct messages between mutual Friends
    socket.on('dm:send', async ({ toId, text } = {}, ack) => {
      if (!rateChecker.allow(socket.id, 'dm', 15, 10_000)) {
        ack?.({ ok: false, error: 'Too many messages. Slow down.' });
        return;
      }
      const userId = socketUsers.get(socket.id);
      const clean = sanitizeText(text);
      if (!userId || !toId || !clean) {
        ack?.({ ok: false });
        return;
      }
      const msg = await store.saveDirectMessage(userId, toId, clean);
      emitToUser(userId, 'dm:message', msg);
      emitToUser(toId, 'dm:message', msg);
      ack?.({ ok: true, message: msg });
    });

    socket.on('disconnect', () => {
      rateChecker.clearSocket(socket.id);
      socketAliases.delete(socket.id);
      matchmaker.removeFromQueue(socket.id);
      const pair = matchmaker.leavePair(socket.id);
      if (pair) {
        io.to(pair.partnerSocketId).emit('match:ended', { reason: 'partner_disconnected' });
      }
      leaveCurrentRoom(socket, activeRoomIdRef);

      const userId = socketUsers.get(socket.id);
      socketUsers.delete(socket.id);
      if (userId && userSockets.has(userId)) {
        userSockets.get(userId).delete(socket.id);
        if (userSockets.get(userId).size === 0) userSockets.delete(userId);
      }
      broadcastPresence();
    });
  });
}
