import { randomUUID } from 'node:crypto';

export class Matchmaker {
  constructor() {
    this.queue = new Map(); // socketId -> entry
    this.pairs = new Map(); // socketId -> pairInfo
  }

  enqueue(candidate) {
    this.removeFromQueue(candidate.socketId);

    const normalized = {
      socketId: candidate.socketId,
      userId: candidate.userId,
      nickname: candidate.nickname,
      avatar: candidate.avatar,
      mode: candidate.mode || 'text',
      interests: (candidate.interests || [])
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 8),
      gender: candidate.gender || 'unspecified',
      region: candidate.region || 'Global',
      wantGender: candidate.wantGender || 'any',
      wantRegion: candidate.wantRegion || 'Global',
      isBoosted: Boolean(candidate.isBoosted),
      isPro: Boolean(candidate.isPro),
      blockedUserIds: new Set(candidate.blockedUserIds || []),
      joinedAt: Date.now(),
    };

    const match = this.#findBestMatch(normalized);
    if (match) {
      this.queue.delete(match.socketId);
      const roomId = `pair_${randomUUID().slice(0, 12)}`;
      const sharedInterests = normalized.interests.filter((i) => match.interests.includes(i));
      const initiatorSocketId = normalized.joinedAt <= match.joinedAt
        ? normalized.socketId
        : match.socketId;

      const pairInfo = {
        roomId,
        mode: normalized.mode,
        sharedInterests,
        startedAt: Date.now(),
        keepUserIds: new Set(),
        users: [normalized, match],
      };

      this.pairs.set(normalized.socketId, {
        ...pairInfo,
        partnerSocketId: match.socketId,
        partner: match,
        isInitiator: normalized.socketId === initiatorSocketId,
      });
      this.pairs.set(match.socketId, {
        ...pairInfo,
        partnerSocketId: normalized.socketId,
        partner: normalized,
        isInitiator: match.socketId === initiatorSocketId,
      });

      return {
        matched: true,
        roomId,
        sharedInterests,
        initiatorSocketId,
        a: normalized,
        b: match,
      };
    }

    this.queue.set(normalized.socketId, normalized);
    return {
      matched: false,
      queuePosition: this.getQueueCount(normalized.mode),
    };
  }

  removeFromQueue(socketId) {
    return this.queue.delete(socketId);
  }

  getPair(socketId) {
    return this.pairs.get(socketId) || null;
  }

  leavePair(socketId) {
    const pair = this.pairs.get(socketId);
    if (!pair) return null;

    this.pairs.delete(socketId);
    this.pairs.delete(pair.partnerSocketId);
    return pair;
  }

  getQueueCount(mode) {
    if (!mode) return this.queue.size;
    let count = 0;
    for (const entry of this.queue.values()) {
      if (entry.mode === mode) count += 1;
    }
    return count;
  }

  getStats() {
    return {
      queued: this.queue.size,
      activePairs: Math.floor(this.pairs.size / 2),
      byMode: {
        video: this.getQueueCount('video'),
        voice: this.getQueueCount('voice'),
        text: this.getQueueCount('text'),
      },
    };
  }

  #findBestMatch(candidate) {
    let best = null;
    let bestScore = -Infinity;

    for (const other of this.queue.values()) {
      if (other.socketId === candidate.socketId) continue;
      if (other.userId && candidate.userId && other.userId === candidate.userId) continue;
      if (other.mode !== candidate.mode) continue;
      if (candidate.blockedUserIds.has(other.userId) || other.blockedUserIds.has(candidate.userId)) {
        continue;
      }

      if (!this.#isFilterCompatible(candidate, other)) continue;
      if (!this.#isFilterCompatible(other, candidate)) continue;

      const sharedCount = candidate.interests.filter((i) => other.interests.includes(i)).length;
      const priorityBonus = (other.isBoosted ? 6 : 0) + (other.isPro ? 3 : 0);
      const waitSeconds = Math.min(30, (Date.now() - other.joinedAt) / 1000);
      const score = sharedCount * 10 + priorityBonus + waitSeconds * 0.2;

      if (score > bestScore) {
        bestScore = score;
        best = other;
      }
    }

    return best;
  }

  #isFilterCompatible(seeker, target) {
    if (seeker.wantGender && seeker.wantGender !== 'any' && target.gender !== seeker.wantGender) {
      return false;
    }
    if (seeker.wantRegion && seeker.wantRegion !== 'Global' && target.region !== seeker.wantRegion) {
      return false;
    }
    return true;
  }
}
