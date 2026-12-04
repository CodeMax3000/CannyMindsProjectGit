import { Queue } from 'bullmq';
import { redis } from '../config/redis.js';

export const OCR_QUEUE_NAME = 'ocr';

export const ocrQueue = new Queue(OCR_QUEUE_NAME, { connection: redis });

export async function enqueueOcrJob(documentId) {
  const jobId = `ocr-${documentId}`;
  const timeout = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Timed out while queueing the OCR job. Is Redis running?')), 5000);
  });

  await Promise.race([
    (async () => {
      const existing = await ocrQueue.getJob(jobId);
      if (existing) {
        const state = await existing.getState();
        if (state === 'failed' || state === 'completed') {
          await existing.remove();
        }
      }
      await ocrQueue.add(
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
}
