import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { HttpError } from './errors.js';

export async function requireAuth(req, _res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  let p;
  try {
    p = jwt.verify(m?.[1] ?? '', process.env.JWT_SECRET);
  } catch {
    return next(new HttpError(401, 'Silakan login terlebih dahulu.'));
  }
  try {
    // Peran & status diambil dari DB agar nonaktif/ubah peran langsung berlaku.
    const [u] = await query('SELECT is_active, role FROM users WHERE id=?', [p.sub]);
    if (!u?.is_active) return next(new HttpError(401, 'Silakan login terlebih dahulu.'));
    req.user = { id: p.sub, role: u.role, name: p.name };
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'Anda tidak memiliki akses ke halaman ini.'));
