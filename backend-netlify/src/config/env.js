import dotenv from 'dotenv';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const backendRoot = import.meta.url
  ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
  : process.cwd();
const isServerless = Boolean(
  process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME,
);

const uploadDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : isServerless
    ? path.join(os.tmpdir(), 'uploads')
    : path.join(backendRoot, 'storage', 'uploads');

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'https://magnificent-pony-20ec21.netlify.app',
  'https://*--magnificent-pony-20ec21.netlify.app',
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
    : []),
];

function patternToMatcher(pattern) {
  if (!pattern.includes('*')) return pattern;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+');
  return new RegExp(`^${escaped}$`, 'i');
}

function parseCorsOrigin(raw) {
  if (!raw) return DEFAULT_CORS_ORIGINS.map(patternToMatcher);
  if (raw.trim() === '*') return true;
  const list = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map(patternToMatcher);
  return list.length === 1 ? list[0] : list;
}

export const env = {
  backendRoot,
  isServerless,
  ocrInline: Boolean(isServerless || process.env.OCR_MODE === 'inline'),
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/ecm_documents',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  uploadDir,
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 20),
  corsOrigin: parseCorsOrigin(process.env.CORS_ORIGIN),
};
