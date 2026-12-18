import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// cwd = server/ lewat workspaces, jadi .env dicari relatif terhadap file ini (lewati di Netlify)
if (!process.env.NETLIFY) {
  dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '.env'), quiet: true });
}
