const DEFAULT_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

export function startKeepAwake({
  url = process.env.KEEP_AWAKE_URL || process.env.RENDER_EXTERNAL_URL || '',
  intervalMs = DEFAULT_INTERVAL_MS,
} = {}) {
  const targetBase = String(url).trim().replace(/\/+$/, '');
  if (!targetBase) {
    return null;
  }

  const healthUrl = `${targetBase}/api/health`;
  const timer = setInterval(async () => {
    try {
      const res = await fetch(healthUrl, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        console.warn(`[keep-awake] Ping returned status ${res.status}`);
      }
    } catch (err) {
      console.warn(`[keep-awake] Ping skipped: ${err.message}`);
    }
  }, intervalMs);

  timer.unref();
  console.log(`[keep-awake] Active every ${Math.round(intervalMs / 60000)} min -> ${healthUrl}`);
  return timer;
}
