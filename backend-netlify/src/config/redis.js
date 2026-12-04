import IORedis from 'ioredis';
import { env } from './env.js';

export const redis = new IORedis(env.redisUrl, {
  maxRetriesPerRequest: null,
  connectTimeout: 5000,
  lazyConnect: env.isServerless,
});

redis.on('error', (error) => {
  console.error('Redis connection error:', error.message);
});
