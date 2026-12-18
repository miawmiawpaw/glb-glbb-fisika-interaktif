import './env.js';
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  connectionLimit: 10,
  idleTimeout: 30000,
  ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
});

export const query = async (sql, params = []) => (await pool.query(sql, params))[0];
export default { query, pool };
