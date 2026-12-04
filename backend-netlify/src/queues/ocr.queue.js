import { Queue } from 'bullmq';
import { createRedisConnection } from '../config/redis.js';

export const OCR_QUEUE_NAME = 'ocr';

let ocrQueue = null;

function getOcrQueue() {
  if (!ocrQueue) {
    const connection = createRedisConnection({
      retryStrategy: (times) => (times > 2 ? null : Math.min(times * 500, 1500)),
    });
    ocrQueue = new Queue(OCR_QUEUE_NAME, { connection });
  }
  return ocrQueue;
}

async function resetOcrQueue() {
  if (!ocrQueue) return;
  const current = ocrQueue;
  ocrQueue = null;
  try {
    await current.close();
  } catch {
    // Ignore close errors while tearing down failed queue connection.
  }
}

export async function enqueueOcrJob(documentId) {
  const jobId = `ocr-${documentId}`;
  const queue = getOcrQueue();
  let timerId;
  const timeout = new Promise((_, reject) => {
    timerId = setTimeout(
      () => reject(new Error('Timed out while queueing the OCR job. Is Redis running?')),
      5000,
    );
  });

  try {
    await Promise.race([
      (async () => {
        const existing = await queue.getJob(jobId);
        if (existing) {
          const state = await existing.getState();
          if (state === 'failed' || state === 'completed') {
            await existing.remove();
          }
        }
        await queue.add(
          'extract',
          { documentId },
          {
            jobId,
            removeOnComplete: 200,
            removeOnFail: 200,
            attempts: 2,
            backoff: { type: 'exponential', delay: 2000 },
          },
        );
      })(),
      timeout,
    ]);
  } catch (error) {
    await resetOcrQueue();
    throw error;
  } finally {
    clearTimeout(timerId);
  }
}
