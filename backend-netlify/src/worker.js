import './queues/ocr.worker.js';
import { terminateOcr } from './ocr/tesseractRunner.js';
import { ocrWorker } from './queues/ocr.worker.js';
import { pool } from './config/db.js';
import { redis } from './config/redis.js';

async function shutdown() {
  await ocrWorker.close();
  await terminateOcr();
  await pool.end();
  redis.disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
