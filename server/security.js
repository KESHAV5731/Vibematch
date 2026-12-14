import { timingSafeEqual } from 'node:crypto';

export function securityHeadersMiddleware(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), payment=()');
  if (req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export function createRateLimiter({
  windowMs = 60_000,
  max = 120,
  message = 'Too many requests. Please slow down.',
} = {}) {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, timestamps] of hits.entries()) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }, Math.max(30_000, windowMs));
  cleanup.unref();

  return function rateLimitMiddleware(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (hits.get(ip) || []).filter((t) => t > cutoff);

    if (recent.length >= max) {
      return res.status(429).json({ error: message });
    }

    recent.push(now);
    hits.set(ip, recent);
    return next();
  };
}

export function createSocketRateChecker() {
  const buckets = new Map();

  return {
    allow(socketId, action, max, windowMs) {
      const key = `${socketId}:${action}`;
      const now = Date.now();
      const cutoff = now - windowMs;
      const recent = (buckets.get(key) || []).filter((t) => t > cutoff);
      if (recent.length >= max) {
        return false;
      }
      recent.push(now);
      buckets.set(key, recent);
      return true;
    },
    clearSocket(socketId) {
      for (const key of buckets.keys()) {
        if (key.startsWith(`${socketId}:`)) {
          buckets.delete(key);
        }
      }
    },
  };
}

export function safeTokenEquals(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
