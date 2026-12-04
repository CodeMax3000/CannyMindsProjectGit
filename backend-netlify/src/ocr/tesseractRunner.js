import { createWorker } from 'tesseract.js';

let workerPromise;
let recognitionQueue = Promise.resolve();

async function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker('eng').catch((error) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

export function recognizeImage(input) {
  const task = recognitionQueue.then(async () => {
    const worker = await getWorker();
    const result = await worker.recognize(input);
    return result?.data?.text || '';
  });
  // Keep the queue alive even if one recognition fails.
  recognitionQueue = task.catch(() => {});
  return task;
}

export async function terminateOcr() {
  if (!workerPromise) return;
  await recognitionQueue;
  const worker = await workerPromise;
  workerPromise = null;
  await worker.terminate();
}
