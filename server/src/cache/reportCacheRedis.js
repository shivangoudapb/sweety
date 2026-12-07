import Redis from 'ioredis';

const TTL_SECONDS = 3600;
const VERSION_PREFIX = 'report:ver:';

export function createRedisReportCacheBackend(redisUrl) {
  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    commandTimeout: 1000,
    lazyConnect: true,
    enableOfflineQueue: false,
    retryStrategy: (times) => (times > 2 ? null : Math.min(times * 200, 800)),
  });

  client.on('error', (err) => {
    console.warn('[report-cache] Redis error:', err.message);
  });

  async function ensureReady() {
    if (client.status === 'wait') {
      await client.connect();
    }
  }

  function cacheKey(userId, version, reportType, selectedDate) {
    return `report:${userId}:v${version}:${reportType}:${selectedDate}`;
  }

  async function getVersion(userId) {
    await ensureReady();
    const raw = await client.get(`${VERSION_PREFIX}${userId}`);
    if (raw === null) {
      return 0;
    }
    const n = Number.parseInt(raw, 10);
    return Number.isNaN(n) ? 0 : n;
  }

  return {
    async getOrSet(userId, reportType, selectedDate, factory) {
      await ensureReady();
      const version = await getVersion(userId);
      const key = cacheKey(userId, version, reportType, selectedDate);
      const hit = await client.get(key);
      if (hit) {
        return { value: JSON.parse(hit), cacheStatus: 'HIT' };
      }
      const value = await factory();
      await client.set(key, JSON.stringify(value), 'EX', TTL_SECONDS);
      return { value, cacheStatus: 'MISS' };
    },
    async invalidateUser(userId) {
      await ensureReady();
      await client.incr(`${VERSION_PREFIX}${userId}`);
    },
    async disconnect() {
      if (client.status !== 'end') {
        await client.quit();
      }
    },
  };
}
