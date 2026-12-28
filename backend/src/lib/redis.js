const globalForCache = globalThis;

if (!globalForCache.__driftMemCache) {
  globalForCache.__driftMemCache = new Map();
}
if (!globalForCache.__driftInFlight) {
  globalForCache.__driftInFlight = new Map();
}

const memCache = globalForCache.__driftMemCache;
const inFlight = globalForCache.__driftInFlight;
const MAX_MEM_ENTRIES = 500;

let redisClient = null;
let redisAvailable = false;

async function getRedisClient() {
  if (!process.env.REDIS_URL) return null;
  if (redisClient && redisAvailable) return redisClient;
  if (redisClient && !redisAvailable) return null;

  try {
    const { default: Redis } = await import("ioredis");
    redisClient = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true,
      enableOfflineQueue: false,
    });
    redisClient.on("ready", () => {
      redisAvailable = true;
    });
    redisClient.on("error", () => {
      redisAvailable = false;
    });
    await redisClient.connect();
    redisAvailable = true;
    return redisClient;
  } catch {
    redisAvailable = false;
    return null;
  }
}

export async function cacheGet(key) {
  const fullKey = `drift:v1:${key}`;
  const client = await getRedisClient();
  if (client) {
    try {
      const val = await client.get(fullKey);
      return val ? JSON.parse(val) : null;
    } catch {
      // Fall through to memory cache
    }
  }

  const entry = memCache.get(fullKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memCache.delete(fullKey);
    return null;
  }
  return entry.value;
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  const fullKey = `drift:v1:${key}`;
  const client = await getRedisClient();
  if (client) {
    try {
      await client.setex(fullKey, ttlSeconds, JSON.stringify(value));
    } catch {
      // Fall through to memory cache
    }
  }

  if (memCache.size >= MAX_MEM_ENTRIES) {
    const firstKey = memCache.keys().next().value;
    if (firstKey) memCache.delete(firstKey);
  }
  memCache.set(fullKey, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDel(key) {
  const fullKey = `drift:v1:${key}`;
  memCache.delete(fullKey);
  const client = await getRedisClient();
  if (client) {
    try {
      await client.del(fullKey);
    } catch {
      // Ignore
    }
  }
}

export async function cacheInvalidatePrefix(prefix) {
  const fullPrefix = `drift:v1:${prefix}`;
  for (const k of memCache.keys()) {
    if (k.startsWith(fullPrefix)) {
      memCache.delete(k);
    }
  }
  const client = await getRedisClient();
  if (client) {
    try {
      const keys = await client.keys(`${fullPrefix}*`);
      if (keys.length > 0) {
        await client.del(...keys);
      }
    } catch {
      // Ignore
    }
  }
}

/**
 * Stampede-safe cache-aside helper (singleflight in-flight coalescing).
 */
export async function cacheGetOrSet(key, ttlSeconds, fetcher) {
  const cached = await cacheGet(key);
  if (cached !== null) {
    return cached;
  }

  if (inFlight.has(key)) {
    return inFlight.get(key);
  }

  const promise = (async () => {
    try {
      const fresh = await fetcher();
      if (fresh !== undefined && fresh !== null) {
        await cacheSet(key, fresh, ttlSeconds);
      }
      return fresh;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}
