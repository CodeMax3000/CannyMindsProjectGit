import { Worker } from 'bullmq';
import { createRedisConnection } from '../config/redis.js';
import { OCR_QUEUE_NAME } from './ocr.queue.js';
import { processOcrJob, markOcrFailed } from '../services/documents.service.js';

export const workerRedis = createRedisConnection();

export const ocrWorker = new Worker(
  OCR_QUEUE_NAME,
  async (job) => {
    try {
      await processOcrJob(job.data.documentId);
    } catch (error) {
      const maxAttempts = job.opts.attempts || 1;
      if (job.attemptsMade + 1 >= maxAttempts) {
        await markOcrFailed(job.data.documentId, error.message || 'OCR failed');
      }
      throw error;
    }
  },
  { connection: workerRedis, concurrency: 2 },
);

ocrWorker.on('completed', (job) => {
  console.log(`OCR job ${job.id} completed`);
});

ocrWorker.on('failed', (job, error) => {
  console.error(`OCR job ${job?.id} failed:`, error.message);
});

console.log('OCR worker listening on queue "%s"', OCR_QUEUE_NAME);
