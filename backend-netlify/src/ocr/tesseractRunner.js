import { access, copyFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { createWorker } from 'tesseract.js';
import { env } from '../config/env.js';

let workerPromise;
let recognitionQueue = Promise.resolve();

async function resolveWorkerOptions() {
  if (!env.isServerless) return {};
  const cachePath = os.tmpdir();
  const bundledLang = path.join(env.backendRoot, 'eng.traineddata');
  const cachedLang = path.join(cachePath, 'eng.traineddata');
  try {
    await access(cachedLang);
  } catch {
    try {
      await access(bundledLang);
      await copyFile(bundledLang, cachedLang);
    } catch {
      // Fall back to tesseract.js default download into tmpdir cachePath.
    }
  }
  return { cachePath };
}

async function getWorker() {
  if (!workerPromise) {
    workerPromise = resolveWorkerOptions()
      .then((options) => createWorker('eng', undefined, options))
      .catch((error) => {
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
