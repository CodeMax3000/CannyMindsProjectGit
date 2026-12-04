import crypto from 'crypto';
import path from 'path';
import multer from 'multer';
import { env } from '../config/env.js';
import { ensureUploadDir } from '../config/storage.js';

const allowedMimeTypes = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/tiff',
  'image/tif',
  'image/x-tiff',
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    ensureUploadDir()
      .then((dir) => cb(null, dir))
      .catch((error) => cb(error));
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
  },
});

function fileFilter(req, file, cb) {
  if (!allowedMimeTypes.has(file.mimetype)) {
    const error = new Error('Only PDF and image files are allowed');
    error.status = 400;
    cb(error);
    return;
  }
  cb(null, true);
}

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024 },
});
