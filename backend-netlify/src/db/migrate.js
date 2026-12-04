import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.js';

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');
const sql = fs.readFileSync(schemaPath, 'utf8');

try {
  await pool.query(sql);
  console.log('Schema applied from schema.sql');
} finally {
  await pool.end();
}
