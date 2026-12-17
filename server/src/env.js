import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// cwd = server/ lewat workspaces, jadi .env dicari relatif terhadap file ini
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });
