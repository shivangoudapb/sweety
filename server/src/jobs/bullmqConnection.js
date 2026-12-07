import Redis from 'ioredis';

/** Dedicated Redis connection for BullMQ (requires maxRetriesPerRequest: null). */
export function createBullmqConnection(redisUrl) {
  return new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    connectTimeout: 5000,
    retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 2000)),
  });
}
