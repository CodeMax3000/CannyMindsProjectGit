import IORedis from 'ioredis';
import { env } from './env.js';

export function createRedisConnection(options = {}) {
  const client = new IORedis(env.redisUrl, {
    maxRetriesPerRequest: null,
    connectTimeout: 5000,
    ...options,
  });

  client.on('error', (error) => {
    console.error('Redis connection error:', error.message);
  });

  return client;
}
