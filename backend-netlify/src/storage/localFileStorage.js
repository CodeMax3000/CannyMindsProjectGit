import { createReadStream } from 'fs';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env.js';
import { HttpError } from '../utils/asyncHandler.js';

export function absolutePath(storagePath) {
  const root = path.resolve(env.uploadDir);
  const full = path.resolve(root, storagePath);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new HttpError(400, 'Invalid storage path');
  }
  return full;
}

export async function removeStoredFile(storagePath) {
  if (!storagePath) return;
  try {
    await fs.unlink(absolutePath(storagePath));
  } catch (error) {
    if (error.code !== 'ENOENT' && error.status !== 400) throw error;
  }
}

export function openReadStream(storagePath) {
  return createReadStream(absolutePath(storagePath));
}
