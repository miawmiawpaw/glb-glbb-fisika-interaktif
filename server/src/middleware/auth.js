import jwt from 'jsonwebtoken';
import { HttpError } from './errors.js';

export function requireAuth(req, _res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  try {
    const p = jwt.verify(m?.[1] ?? '', process.env.JWT_SECRET);
    req.user = { id: p.sub, role: p.role, name: p.name };
    next();
  } catch {
    next(new HttpError(401, 'Silakan login terlebih dahulu.'));
  }
}

export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'Anda tidak memiliki akses ke halaman ini.'));
