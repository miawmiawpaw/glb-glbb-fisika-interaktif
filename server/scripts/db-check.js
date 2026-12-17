import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: new URL('../../.env', import.meta.url) });

try {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
  });
  await c.end();
  console.log('OK - MySQL/MariaDB terhubung.');
} catch {
  console.error('MySQL belum jalan — nyalakan MySQL di XAMPP Control Panel');
  process.exit(1);
}
