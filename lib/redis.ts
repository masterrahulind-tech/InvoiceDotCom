/**
 * Lightweight Redis cache client supporting Upstash Redis REST API
 * (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) with an automatic
 * bounded in-memory LRU fallback when Redis env vars are not configured.
 */

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const MEMORY_CACHE_MAX = 500;
const memoryCache = new Map<string, MemoryEntry>();

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

async function redisCommand<T = unknown>(command: (string | number)[]): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: T };
    return data.result ?? null;
  } catch {
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const cfg = getRedisConfig();
  if (cfg) {
    const raw = await redisCommand<string>(["GET", key]);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  // Refresh LRU order
  memoryCache.delete(key);
  memoryCache.set(key, entry);
  try {
    return JSON.parse(entry.value) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
  const serialized = JSON.stringify(value);
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(["SET", key, serialized, "EX", Math.max(1, Math.floor(ttlSeconds))]);
    return;
  }

  if (memoryCache.size >= MEMORY_CACHE_MAX) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + Math.max(1, ttlSeconds) * 1000,
  });
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCommand(["DEL", ...keys]);
    return;
  }
  for (const k of keys) {
    memoryCache.delete(k);
  }
}

export async function cacheInvalidatePrefix(prefix: string): Promise<void> {
  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(prefix)) memoryCache.delete(k);
  }
  const cfg = getRedisConfig();
  if (cfg) {
    const keys = await redisCommand<string[]>(["KEYS", `${prefix}*`]);
    if (Array.isArray(keys) && keys.length > 0) {
      await redisCommand(["DEL", ...keys]);
    }
  }
}

export async function cachedFetch<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const hit = await cacheGet<T>(key);
  if (hit !== null) return hit;
  const fresh = await fetcher();
  await cacheSet(key, fresh, ttlSeconds);
  return fresh;
}
