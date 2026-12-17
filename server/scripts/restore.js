// npm run db:restore -- backups/glb-YYYYMMDD.sql  (menimpa tabel di DB_NAME)
import '../src/env.js';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const e = process.env, db = e.DB_NAME || 'glb';
const arg = process.argv[2];
if (!arg) {
  console.error('Sebutkan berkasnya, mis. npm run db:restore -- backups/glb-20261217.sql');
  process.exit(1);
}
const file = path.resolve(fileURLToPath(new URL('../../', import.meta.url)), arg);
if (!fs.existsSync(file)) {
  console.error(`Berkas tidak ditemukan: ${file}`);
  process.exit(1);
}
const bin = e.MYSQL_BIN || (process.platform === 'win32' ? 'C:/xampp/mysql/bin/mysql.exe' : 'mysql');
const fd = fs.openSync(file, 'r');
const r = spawnSync(bin, [
  `--host=${e.DB_HOST || '127.0.0.1'}`, `--port=${e.DB_PORT || 3306}`, `--user=${e.DB_USER || 'root'}`,
  '--default-character-set=utf8mb4', db,
], { stdio: [fd, 'inherit', 'inherit'], env: { ...e, MYSQL_PWD: e.DB_PASS || '' } });
fs.closeSync(fd);
if (r.error || r.status !== 0) {
  console.error(`Pemulihan gagal: ${r.error?.message ?? `mysql keluar dengan kode ${r.status}`}. Pastikan MySQL di XAMPP jalan dan database "${db}" ada.`);
  process.exit(1);
}
console.log(`Database "${db}" dipulihkan dari ${file}`);
