// npm run db:backup -> backups/<DB_NAME>-YYYYMMDD-HHmmss.sql (argumen opsional mengganti awalan nama)
import '../src/env.js';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const e = process.env, db = e.DB_NAME || 'glb';
const dir = fileURLToPath(new URL('../../backups/', import.meta.url));
fs.mkdirSync(dir, { recursive: true });
const d = new Date(), p = (n) => String(n).padStart(2, '0');
const file = `${dir}${process.argv[2] || db}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.sql`;
if (fs.existsSync(file)) {
  console.error(`Cadangan ${file} sudah ada. Tunggu sedetik lalu ulangi.`);
  process.exit(1);
}
const bin = e.MYSQLDUMP_BIN || (process.platform === 'win32' ? 'C:/xampp/mysql/bin/mysqldump.exe' : 'mysqldump');
const r = spawnSync(bin, [
  `--host=${e.DB_HOST || '127.0.0.1'}`, `--port=${e.DB_PORT || 3306}`, `--user=${e.DB_USER || 'root'}`,
  '--single-transaction', '--default-character-set=utf8mb4', `--result-file=${file}.tmp`, db,
], { stdio: 'inherit', env: { ...e, MYSQL_PWD: e.DB_PASS || '' } });
if (r.error || r.status !== 0) {
  // Cadangan lama dengan nama yang sama tidak tertimpa oleh dump yang gagal.
  fs.rmSync(`${file}.tmp`, { force: true });
  console.error(`Cadangan gagal: ${r.error?.message ?? `mysqldump keluar dengan kode ${r.status}`}. Pastikan MySQL di XAMPP sudah jalan.`);
  process.exit(1);
}
fs.renameSync(`${file}.tmp`, file);
console.log(`Cadangan tersimpan: ${file}`);
