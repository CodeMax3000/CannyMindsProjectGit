import { ocrWorker, workerRedis } from './queues/ocr.worker.js';
import { terminateOcr } from './ocr/tesseractRunner.js';
import { pool } from './config/db.js';

async function shutdown() {
  await ocrWorker.close();
  await terminateOcr();
  await pool.end();
  workerRedis.disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
