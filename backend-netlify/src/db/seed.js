import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.js';

const seedPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'seed.sql',
);
const sql = fs.readFileSync(seedPath, 'utf8');

try {
  await pool.query(sql);
  console.log('Invoice template seeded from seed.sql');
} finally {
  await pool.end();
}
