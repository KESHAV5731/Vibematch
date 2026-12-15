import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createDatabase } from '../db.js';
import { Matchmaker } from '../matchmaker.js';
import { createApp } from '../index.js';
import { translateMessage } from '../translate.js';
import { validateDisplayName } from '../moderation.js';

const require = createRequire(import.meta.url);
const { io: Client } = require('../../client/node_modules/socket.io-client');

test('Matchmaker prioritizes shared interests and enforces VIP filters', () => {
  const mm = new Matchmaker();

  // User A queued looking for coding + music
  mm.enqueue({
    socketId: 's1',
    userId: 'u1',
    nickname: 'Alice',
    avatar: '⚡',
    mode: 'text',
    interests: ['coding', 'music'],
    gender: 'female',
    region: 'India',
  });

  // User B queued with no shared interests
  mm.enqueue({
    socketId: 's2',
    userId: 'u2',
    nickname: 'Bob',
    avatar: '🔥',
    mode: 'video', // different mode
    interests: ['sports'],
    gender: 'male',
    region: 'India',
  });

  // User C joins text mode with shared interest 'coding' -> should match Alice
  const res = mm.enqueue({
    socketId: 's3',
    userId: 'u3',
    nickname: 'Charlie',
    avatar: '🎧',
    mode: 'text',
    interests: ['coding'],
    gender: 'male',
    region: 'India',
    wantGender: 'female',
  });

  assert.equal(res.matched, true);
  assert.equal(res.a.userId, 'u3');
  assert.equal(res.b.userId, 'u1');
  assert.deepEqual(res.sharedInterests, ['coding']);
});

test('VibeStore handles atomic coins, gifts, Pro upgrade, and student groups', () => {
  const store = createDatabase(':memory:');
  try {
    const alice = store.ensureUser('alice_1', { nickname: 'Alice' });
    const bob = store.ensureUser('bob_1', { nickname: 'Bob' });

    assert.equal(alice.coins, 100);
    assert.throws(() => store.adjustCoins('alice_1', -500, 'test'), /INSUFFICIENT_COINS/);

    // Gift: Rose costs 10, creator gets 70% = 7
    const giftRes = store.sendGift('alice_1', 'bob_1', 'rose');
    assert.equal(giftRes.sender.coins, 90);
    assert.equal(giftRes.recipient.coins, 107);

    // Daily claim works once, then respects cooldown
    const claim1 = store.claimDailyReward('alice_1');
    assert.equal(claim1.claimed, true);
    assert.equal(claim1.user.coins, 125);
    const claim2 = store.claimDailyReward('alice_1');
    assert.equal(claim2.claimed, false);

    // Student room with passcode & entry fee
    const room = store.createRoom({
      hostId: 'alice_1',
      title: 'GATE CS Study Batch',
      topic: 'study',
      description: 'Daily OS & DBMS revision',
      entryCoins: 20,
      isPrivate: true,
      passcode: 'gate2027',
    });
    assert.equal(room.hasPasscode, true);
    assert.throws(() => store.unlockRoom(room.id, 'bob_1', 'wrong'), /INVALID_PASSCODE/);

    const unlocked = store.unlockRoom(room.id, 'bob_1', 'gate2027');
    assert.equal(unlocked.unlocked, true);
    assert.equal(unlocked.user.coins, 87); // 107 - 20
    assert.equal(store.getUser('alice_1').coins, 141); // 125 + 80% of 20 (16)
  } finally {
    store.close();
  }
});

test('End-to-end Socket.IO matching, Vibe Sync, gifts, and mutual Keep', async () => {
  const { server, store } = await createApp({ dbPath: ':memory:', databaseUrl: '' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const c1 = Client(baseUrl, { transports: ['websocket'] });
  const c2 = Client(baseUrl, { transports: ['websocket'] });

  const emitAck = (sock, event, payload) =>
    new Promise((resolve) => sock.emit(event, payload, resolve));

  const waitFor = (sock, event) =>
    new Promise((resolve) => sock.once(event, resolve));

  try {
    await Promise.all([waitFor(c1, 'connect'), waitFor(c2, 'connect')]);
    const auth1 = await emitAck(c1, 'auth:hello', { nickname: 'StudentA' });
    const auth2 = await emitAck(c2, 'auth:hello', { nickname: 'StudentB' });
    assert.equal(auth1.ok, true);
    assert.equal(auth2.ok, true);

    const match1Promise = waitFor(c1, 'match:found');
    const match2Promise = waitFor(c2, 'match:found');

    await emitAck(c1, 'queue:join', { mode: 'text', interests: ['dsa'] });
    await emitAck(c2, 'queue:join', { mode: 'text', interests: ['dsa'] });

    const [m1, m2] = await Promise.all([match1Promise, match2Promise]);
    assert.equal(m1.roomId, m2.roomId);
    assert.deepEqual(m1.sharedInterests, ['dsa']);

    // Mutual Vibe Sync invite -> accept -> synced media state
    const invitedPromise = waitFor(c2, 'vibesync:invited');
    await emitAck(c1, 'vibesync:invite', {});
    const invited = await invitedPromise;
    assert.equal(invited.fromName, 'StudentA');

    const started1 = waitFor(c1, 'vibesync:started');
    const started2 = waitFor(c2, 'vibesync:started');
    c2.emit('vibesync:respond', { accept: true });
    await Promise.all([started1, started2]);

    const mediaPromise = waitFor(c2, 'vibesync:state');
    c1.emit('vibesync:state', {
      action: 'load',
      sourceType: 'youtube',
      youtubeId: 'jfKfPfyJRdk',
      isPlaying: true,
    });
    const mediaState = await mediaPromise;
    assert.equal(mediaState.youtubeId, 'jfKfPfyJRdk');
    assert.equal(mediaState.isPlaying, true);

    // Mutual Keep -> Friends
    const keptPromise = waitFor(c1, 'match:kept');
    await emitAck(c1, 'match:keep', {});
    await emitAck(c2, 'match:keep', {});
    const kept = await keptPromise;
    assert.equal(kept.mutual, true);

    // Block permanently prevents re-matching
    const endPromise = waitFor(c2, 'match:ended');
    const blockAck = await emitAck(c1, 'match:block', {});
    assert.equal(blockAck.ok, true);
    await endPromise;

    const q1 = await emitAck(c1, 'queue:join', { mode: 'text' });
    const q2 = await emitAck(c2, 'queue:join', { mode: 'text' });
    assert.equal(q1.matched, false);
    assert.equal(q2.matched, false);
  } finally {
    c1.disconnect();
    c2.disconnect();
    store.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Referral system rewards both inviter and new user and prevents abuse', () => {
  const store = createDatabase(':memory:');
  try {
    const inviter = store.ensureUser('inviter_1', { nickname: 'Inviter' });
    assert.ok(inviter.referralCode.startsWith('VIBE'));

    // Self-referral blocked
    assert.throws(() => store.applyReferral('inviter_1', inviter.referralCode), /CANNOT_REFER_SELF/);

    // New user joins via referral code
    const newbie = store.ensureUser('newbie_1', {
      nickname: 'Newbie',
      referralCode: inviter.referralCode,
    });
    assert.equal(newbie.coins, 150); // 100 welcome + 50 referral bonus
    assert.equal(store.getUser('inviter_1').coins, 175); // 100 welcome + 75 reward

    // Duplicate claim blocked
    assert.throws(() => store.applyReferral('newbie_1', inviter.referralCode), /REFERRAL_ALREADY_USED/);

    const stats = store.getReferralStats('inviter_1');
    assert.equal(stats.referredCount, 1);
    assert.equal(stats.totalEarned, 75);
  } finally {
    store.close();
  }
});

test('Country filter is free while Gender filter charges coins, and translator works across languages', async () => {
  const { server, store } = await createApp({ dbPath: ':memory:', databaseUrl: '' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const c1 = Client(baseUrl, { transports: ['websocket'] });
  const emitAck = (sock, event, payload) =>
    new Promise((resolve) => sock.emit(event, payload, resolve));
  const waitFor = (sock, event) =>
    new Promise((resolve) => sock.once(event, resolve));

  try {
    await waitFor(c1, 'connect');
    const auth1 = await emitAck(c1, 'auth:hello', { nickname: 'GlobalUser', region: 'India' });
    assert.equal(auth1.user.coins, 100);

    // Selecting foreign country filter only -> 0 coins charged!
    const q1 = await emitAck(c1, 'queue:join', {
      mode: 'text',
      wantRegion: 'United States',
      wantGender: 'any',
    });
    assert.equal(q1.ok, true);
    assert.equal(q1.user.coins, 100);

    c1.emit('queue:leave');

    // Selecting Gender filter -> 15 coins charged!
    const q2 = await emitAck(c1, 'queue:join', {
      mode: 'text',
      wantRegion: 'United States',
      wantGender: 'female',
    });
    assert.equal(q2.ok, true);
    assert.equal(q2.user.coins, 85);

    const es = await translateMessage('hello', 'es');
    assert.ok(es.translatedText.toLowerCase().includes('hola'));
    const hi = await translateMessage('how are you', 'hi');
    assert.ok(hi.translatedText.length > 0);

    // Feedback API saves user feedback and validates empty text
    const badFb = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: 5, message: '' }),
    });
    assert.equal(badFb.status, 400);

    const fbRes = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: auth1.user.id,
        rating: 5,
        category: 'ui',
        message: 'Looks super clean!',
      }),
    });
    assert.equal(fbRes.status, 201);
    const fbData = await fbRes.json();
    assert.equal(fbData.ok, true);
    assert.equal(fbData.feedback.rating, 5);

    const token = auth1.authToken;
    assert.ok(token);

    // Security check: spoofing userId without valid session token fails with 401
    const spoofRes = await fetch(`${baseUrl}/api/users/${auth1.user.id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'Hacker', gender: 'male' }),
    });
    assert.equal(spoofRes.status, 401);
    assert.equal(spoofRes.headers.get('x-content-type-options'), 'nosniff');

    // Genuine name validation & Profile update with Gender
    assert.equal(validateDisplayName('Aarav Sharma').ok, true);
    assert.equal(validateDisplayName('Priya').ok, true);
    assert.equal(validateDisplayName('f.u.c.k').ok, false);
    assert.equal(validateDisplayName('chutiya123').ok, false);
    assert.equal(validateDisplayName('https://scam.com').ok, false);
    assert.equal(validateDisplayName('12345').ok, false);

    const badProfile = await fetch(`${baseUrl}/api/users/${auth1.user.id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-session-token': token },
      body: JSON.stringify({ nickname: 'bhenchod99', gender: 'male' }),
    });
    assert.equal(badProfile.status, 400);

    const goodProfile = await fetch(`${baseUrl}/api/users/${auth1.user.id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-session-token': token },
      body: JSON.stringify({ nickname: 'Aarav', gender: 'male' }),
    });
    assert.equal(goodProfile.status, 200);
    const gpData = await goodProfile.json();
    assert.equal(gpData.user.nickname, 'Aarav');
    assert.equal(gpData.user.gender, 'male');

    // Ad reward cooldown prevents unlimited coin clicking
    const ad1 = await fetch(`${baseUrl}/api/users/${auth1.user.id}/ad-reward`, {
      method: 'POST',
      headers: { 'x-session-token': token },
    });
    const ad1Data = await ad1.json();
    assert.equal(ad1Data.claimed, true);

    const ad2 = await fetch(`${baseUrl}/api/users/${auth1.user.id}/ad-reward`, {
      method: 'POST',
      headers: { 'x-session-token': token },
    });
    const ad2Data = await ad2.json();
    assert.equal(ad2Data.claimed, false);
    assert.equal(ad2Data.reason, 'COOLDOWN');

    // Unverified coin pack purchase & Pro preview blocked (402)
    const buyRes = await fetch(`${baseUrl}/api/users/${auth1.user.id}/purchase-coins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': token },
      body: JSON.stringify({ packId: 'whale' }),
    });
    assert.equal(buyRes.status, 402);

    const proRes = await fetch(`${baseUrl}/api/users/${auth1.user.id}/activate-pro`, {
      method: 'POST',
      headers: { 'x-session-token': token },
    });
    assert.equal(proRes.status, 402);

    // Delete My Data requires valid session token and removes user data cleanly
    const unauthDel = await fetch(`${baseUrl}/api/users/${auth1.user.id}`, {
      method: 'DELETE',
    });
    assert.equal(unauthDel.status, 401);

    const authDel = await fetch(`${baseUrl}/api/users/${auth1.user.id}`, {
      method: 'DELETE',
      headers: { 'x-session-token': token },
    });
    assert.equal(authDel.status, 200);
    const delJson = await authDel.json();
    assert.equal(delJson.deleted, true);
    assert.equal(store.getUser(auth1.user.id), null);
  } finally {
    c1.disconnect();
    store.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Anonymous Mode masks user display identity in 1-on-1 stranger chats', async () => {
  const { server, store } = await createApp({ dbPath: ':memory:', databaseUrl: '' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const s1 = Client(baseUrl, { transports: ['websocket'] });
  const s2 = Client(baseUrl, { transports: ['websocket'] });

  const emitAck = (sock, event, payload) =>
    new Promise((resolve) => sock.emit(event, payload, resolve));
  const waitFor = (sock, event) =>
    new Promise((resolve) => sock.once(event, resolve));

  try {
    await Promise.all([waitFor(s1, 'connect'), waitFor(s2, 'connect')]);
    const a1 = await emitAck(s1, 'auth:hello', { nickname: 'SecretRohan', region: 'India' });
    await emitAck(s2, 'auth:hello', { nickname: 'Meera', region: 'India' });

    const matchP2 = waitFor(s2, 'match:found');
    await emitAck(s1, 'queue:join', {
      mode: 'text',
      interests: ['coding'],
      anonymous: true,
    });
    await emitAck(s2, 'queue:join', {
      mode: 'text',
      interests: ['coding'],
      anonymous: false,
    });

    const m2 = await matchP2;
    assert.ok(m2.partner.nickname.startsWith('Anonymous #'));
    assert.notEqual(m2.partner.nickname, 'SecretRohan');
    assert.equal(m2.partner.avatar, '🎭');
    assert.equal(m2.partner.id, a1.user.id);

    const msgP2 = waitFor(s2, 'chat:message');
    s1.emit('chat:message', { text: 'Guess who!' });
    const msg = await msgP2;
    assert.ok(msg.senderName.startsWith('Anonymous #'));
  } finally {
    s1.disconnect();
    s2.disconnect();
    store.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('AI Companions offer free study & chill chat while gating VIP AI personas and AI voice with coins', async () => {
  const { server, store } = await createApp({ dbPath: ':memory:', databaseUrl: '' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const sess = await fetch(`${baseUrl}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'StudentKeshav', region: 'India' }),
    });
    const { user, authToken } = await sess.json();
    assert.equal(user.coins, 100);

    // 1. Free Study AI (Aarav) solves math/study doubt at 0 coins
    const studyRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': authToken },
      body: JSON.stringify({
        userId: user.id,
        personaId: 'ai_aarav',
        message: 'Solve 25 * 4 + 10',
        topic: 'study',
      }),
    });
    assert.equal(studyRes.status, 200);
    const studyJson = await studyRes.json();
    assert.equal(studyJson.ok, true);
    assert.ok(studyJson.reply.text.includes('110'));
    assert.equal(store.getUser(user.id).coins, 100);

    // 2. VIP AI Girl (Sofia) requires unlock before chatting
    const lockedRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': authToken },
      body: JSON.stringify({
        userId: user.id,
        personaId: 'ai_sofia',
        message: 'Hola Sofia!',
      }),
    });
    assert.equal(lockedRes.status, 402);

    const unlockVip = await fetch(`${baseUrl}/api/ai/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': authToken },
      body: JSON.stringify({ userId: user.id, featureKey: 'ai_sofia' }),
    });
    assert.equal(unlockVip.status, 200);
    const vipData = await unlockVip.json();
    assert.equal(vipData.user.coins, 80);

    const unlockedChat = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': authToken },
      body: JSON.stringify({
        userId: user.id,
        personaId: 'ai_sofia',
        message: 'Hola Sofia!',
      }),
    });
    assert.equal(unlockedChat.status, 200);

    // 3. AI Voice unlock charges 15 coins
    const unlockVoice = await fetch(`${baseUrl}/api/ai/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-session-token': authToken },
      body: JSON.stringify({ userId: user.id, featureKey: 'ai_voice' }),
    });
    assert.equal(unlockVoice.status, 200);
    const voiceData = await unlockVoice.json();
    assert.equal(voiceData.user.coins, 65);
    assert.ok(voiceData.features.includes('ai_voice'));

    const listRes = await fetch(`${baseUrl}/api/ai/personas?userId=${user.id}`);
    const listJson = await listRes.json();
    assert.equal(listJson.voiceUnlocked, true);
    assert.equal(listJson.personas.find((p) => p.id === 'ai_sofia').unlocked, true);
  } finally {
    store.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
