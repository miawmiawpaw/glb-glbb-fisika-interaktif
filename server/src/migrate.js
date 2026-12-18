import './env.js';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const dir = fileURLToPath(new URL('../db/', import.meta.url));

export async function migrate(dbName = process.env.DB_NAME) {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS || '',
    charset: 'utf8mb4',
    multipleStatements: true,
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });
  try {
    try {
      await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    } catch (e) {
      if (e.code !== 'ER_DBACCESS_DENIED_ERROR') throw e;
    }
    await conn.query(`USE \`${dbName}\``);
    const hash = bcrypt.hashSync('Password123', 10);
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) {
      const sql = fs.readFileSync(dir + f, 'utf8').replaceAll('{{PASSWORD_HASH}}', hash);
      await conn.query(sql);
      console.log('OK', f);
    }
  } finally {
    await conn.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await migrate();
}
