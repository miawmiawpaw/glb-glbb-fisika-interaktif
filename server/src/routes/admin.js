import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db, { query } from '../db.js';
import { logActivity } from '../log.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { checkPassword } from './auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const ROLES = ['siswa', 'guru', 'admin'];

router.get('/users', wrap(async (req, res) => {
  const where = [], args = [];
  const q = str(req.query.q);
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    where.push('(name LIKE ? OR email LIKE ?)');
    args.push(like, like);
  }
  if (ROLES.includes(req.query.role)) { where.push('role=?'); args.push(req.query.role); }
  const rows = await query(
    `SELECT id, name, email, role, is_verified, is_active, created_at FROM users ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT 100`, args);
  res.json(rows.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, isVerified: !!u.is_verified, isActive: !!u.is_active, createdAt: u.created_at })));
}));

router.post('/users', wrap(async (req, res) => {
  const name = str(req.body.name), email = str(req.body.email).toLowerCase(), { password } = req.body;
  const fields = {};
  if (name.length < 2 || name.length > 100) fields.name = 'Nama harus 2 sampai 100 karakter.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) fields.email = 'Format email tidak valid. Contoh: nama@sekolah.id.';
  const pw = checkPassword(password);
  if (pw) fields.password = pw;
  if (Object.keys(fields).length) throw new HttpError(400, 'Data guru belum benar.', fields);
  const [dup] = await query('SELECT id FROM users WHERE email=?', [email]);
  if (dup) throw new HttpError(409, 'Email sudah terdaftar.', { email: 'Email sudah terdaftar.' });
  const r = await query("INSERT INTO users (name, email, password_hash, role, is_verified, is_active, guardian_consent) VALUES (?, ?, ?, 'guru', 1, 1, 0)", [name, email, await bcrypt.hash(password, 10)]);
  res.status(201).json({ id: r.insertId, name, email, role: 'guru', isVerified: true, isActive: true });
}));

router.patch('/users/:id', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const { role, isActive } = req.body;
  if (role !== undefined && !ROLES.includes(role)) throw new HttpError(400, 'Peran harus siswa, guru, atau admin.');
  if (isActive !== undefined && typeof isActive !== 'boolean') throw new HttpError(400, 'Status aktif harus true atau false.');
  const conn = await db.pool.getConnection();
  let target, newRole, newActive;
  try {
    await conn.beginTransaction();
    // Kunci semua admin aktif agar dua permintaan bersamaan tidak sama-sama lolos.
    const [admins] = await conn.query("SELECT id FROM users WHERE role='admin' AND is_active=1 FOR UPDATE");
    [[target]] = await conn.query('SELECT id, role, is_active FROM users WHERE id=? FOR UPDATE', [id]);
    if (!target) throw new HttpError(404, 'Pengguna tidak ditemukan.');
    newRole = role ?? target.role;
    newActive = isActive ?? !!target.is_active;
    const demoted = target.role === 'admin' && target.is_active && (newRole !== 'admin' || !newActive);
    if (demoted && admins.length <= 1) throw new HttpError(409, 'Admin aktif terakhir tidak bisa dinonaktifkan atau diturunkan.');
    await conn.query('UPDATE users SET role=?, is_active=? WHERE id=?', [newRole, newActive ? 1 : 0, id]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  if (newRole !== target.role) await logActivity(req.user.id, 'role_change', `user:${id} ${target.role}->${newRole}`);
  if (target.is_active && !newActive) await logActivity(req.user.id, 'account_deactivate', `user:${id}`);
  res.json({ id, role: newRole, isActive: newActive });
}));

router.get('/logs', wrap(async (req, res) => {
  const where = [], args = [];
  if (typeof req.query.action === 'string' && req.query.action) { where.push('l.action=?'); args.push(req.query.action); }
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
  const rows = await query(
    `SELECT l.id, l.action, l.target, l.created_at, u.id AS uid, u.name, u.email FROM activity_logs l LEFT JOIN users u ON u.id=l.user_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY l.id DESC LIMIT ?`, [...args, limit]);
  res.json(rows.map((r) => ({ id: r.id, action: r.action, target: r.target, createdAt: r.created_at, user: r.uid ? { id: r.uid, name: r.name, email: r.email } : null })));
}));

export default router;
