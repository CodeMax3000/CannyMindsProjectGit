import { app } from './app.js';
import { env } from './config/env.js';
import { ensureUploadDir } from './config/storage.js';

await ensureUploadDir();

app.listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}`);
});
