import fs from 'fs/promises';
import { env } from './env.js';

export async function ensureUploadDir() {
  await fs.mkdir(env.uploadDir, { recursive: true });
  return env.uploadDir;
}
