import { query } from './db.js';

export const logActivity = (userId, action, target = null) =>
  query('INSERT INTO activity_logs (user_id, action, target) VALUES (?, ?, ?)', [userId, action, target]);
