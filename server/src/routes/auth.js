import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db, { query } from '../db.js';
import { logActivity } from '../log.js';
import { sendMail } from '../mail.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';

const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const BAD_TOKEN = 'Tautan tidak valid atau sudah kedaluwarsa.';
const str = (v) => (typeof v === 'string' ? v.trim() : '');

// Waktu kedaluwarsa & kunci dihitung di SQL (NOW()) agar konsisten satu jam server DB.
async function issueToken(userId, type) {
  const raw = crypto.randomBytes(32).toString('hex');
  await query("INSERT INTO auth_tokens (user_id, type, token_hash, expires_at) VALUES (?, ?, ?, NOW() + INTERVAL 60 MINUTE)", [userId, type, sha(raw)]);
  return raw;
}

async function mail(to, subject, html) {
  try {
    await sendMail({ to, subject, html });
  } catch (e) {
    console.error('Gagal mengirim email:', e.message);
  }
}

// Menandai token terpakai secara atomik; mengembalikan user_id atau melempar 400.
async function consumeToken(raw, type) {
  const h = sha(str(raw));
  const [t] = await query("SELECT id, user_id FROM auth_tokens WHERE token_hash=? AND type=? AND used_at IS NULL AND expires_at > NOW()", [h, type]);
  if (!t) throw new HttpError(400, BAD_TOKEN);
  const r = await query('UPDATE auth_tokens SET used_at=NOW() WHERE id=? AND used_at IS NULL', [t.id]);
  if (!r.affectedRows) throw new HttpError(400, BAD_TOKEN);
  return t.user_id;
}

// bcrypt hanya membaca 72 byte pertama.
export const checkPassword = (p) => {
  if (typeof p !== 'string' || p.length < 8) return 'Kata sandi minimal 8 karakter.';
  return Buffer.byteLength(p) > 72 ? 'Kata sandi maksimal 72 byte (sekitar 72 huruf/angka). Persingkat kata sandinya.' : null;
};

// Atomik di SQL (SET dievaluasi kiri ke kanan): tebakan paralel tidak bisa melewati kunci.
const recordFailure = (id) => query('UPDATE users SET failed_logins = IF(locked_until IS NOT NULL AND locked_until <= NOW(), 1, failed_logins + 1), locked_until = IF(failed_logins >= 5, NOW() + INTERVAL 15 MINUTE, NULL) WHERE id=? AND (locked_until IS NULL OR locked_until <= NOW())', [id]);

router.post('/register', wrap(async (req, res) => {
  const name = str(req.body.name), email = str(req.body.email).toLowerCase(), { password, guardianConsent } = req.body;
  const fields = {};
  if (name.length < 2 || name.length > 100) fields.name = 'Nama harus 2 sampai 100 karakter.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) fields.email = 'Format email tidak valid. Contoh: nama@sekolah.id.';
  const pw = checkPassword(password);
  if (pw) fields.password = pw;
  if (guardianConsent !== true) fields.guardianConsent = 'Persetujuan orang tua/wali wajib dicentang.';
  if (Object.keys(fields).length) throw new HttpError(400, 'Data pendaftaran belum benar.', fields);

  const [dup] = await query('SELECT id FROM users WHERE email=?', [email]);
  if (dup) throw new HttpError(409, 'Email sudah terdaftar.', { email: 'Email sudah terdaftar.' });
  const hash = await bcrypt.hash(password, 10);
  const r = await query("INSERT INTO users (name, email, password_hash, role, guardian_consent) VALUES (?, ?, ?, 'siswa', 1)", [name, email, hash]);
  const raw = await issueToken(r.insertId, 'verify');
  const link = `${process.env.APP_URL}/verifikasi?token=${raw}`;
  await mail(email, 'Verifikasi akun GLB & GLBB', `<p>Halo ${name.replace(/[<>&]/g, '')}, klik tautan berikut untuk memverifikasi akun (berlaku 60 menit):</p><p><a href="${link}">${link}</a></p>`);
  res.status(201).json({ ok: true });
}));

router.post('/verify', wrap(async (req, res) => {
  const uid = await consumeToken(req.body.token, 'verify');
  await query('UPDATE users SET is_verified=1 WHERE id=?', [uid]);
  res.json({ ok: true });
}));

router.post('/login', wrap(async (req, res) => {
  const email = str(req.body.email).toLowerCase(), password = typeof req.body.password === 'string' ? req.body.password : '';
  const [u] = await query('SELECT *, (locked_until IS NOT NULL AND locked_until > NOW()) AS locked FROM users WHERE email=?', [email]);
  if (u?.locked) throw new HttpError(423, 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.');
  if (!u || !(await bcrypt.compare(password, u.password_hash))) {
    if (u) await recordFailure(u.id);
    throw new HttpError(401, 'Email atau kata sandi salah.');
  }
  if (!u.is_verified) throw new HttpError(403, 'Akun belum diverifikasi. Cek email Anda.');
  if (!u.is_active) throw new HttpError(403, 'Akun dinonaktifkan. Hubungi admin.');
  await query('UPDATE users SET failed_logins=0, locked_until=NULL WHERE id=?', [u.id]);
  await logActivity(u.id, 'login', u.email);
  const token = jwt.sign({ sub: u.id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { id: u.id, name: u.name, email: u.email, role: u.role } });
}));

router.post('/forgot', wrap(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const [u] = await query('SELECT id FROM users WHERE email=?', [email]);
  if (u) {
    const link = `${process.env.APP_URL}/reset-sandi?token=${await issueToken(u.id, 'reset')}`;
    await mail(email, 'Atur ulang kata sandi', `<p>Klik tautan berikut untuk mengatur ulang kata sandi (berlaku 60 menit):</p><p><a href="${link}">${link}</a></p>`);
  }
  res.json({ ok: true });
}));

router.post('/reset', wrap(async (req, res) => {
  const pw = checkPassword(req.body.password);
  if (pw) throw new HttpError(400, pw, { password: pw });
  const uid = await consumeToken(req.body.token, 'reset');
  // Tautan reset membuktikan kepemilikan email, jadi sekalian terverifikasi.
  await query('UPDATE users SET password_hash=?, is_verified=1, failed_logins=0, locked_until=NULL WHERE id=?', [await bcrypt.hash(req.body.password, 10), uid]);
  res.json({ ok: true });
}));

router.get('/me', requireAuth, wrap(async (req, res) => {
  const [u] = await query('SELECT id, name, email, role FROM users WHERE id=? AND is_active=1', [req.user.id]);
  if (!u) throw new HttpError(401, 'Silakan login terlebih dahulu.');
  res.json(u);
}));

// Hapus akun (UU 27/2022): progres, attempt, keanggotaan kelas & token ikut terhapus lewat ON DELETE CASCADE.
router.delete('/me', requireAuth, wrap(async (req, res) => {
  const id = req.user.id, password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!password) throw new HttpError(400, 'Isi kata sandimu untuk konfirmasi.', { password: 'Isi kata sandimu untuk konfirmasi.' });
  const [u] = await query('SELECT password_hash, (locked_until IS NOT NULL AND locked_until > NOW()) AS locked FROM users WHERE id=?', [id]);
  if (u?.locked) throw new HttpError(423, 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.');
  if (!u || !(await bcrypt.compare(password, u.password_hash))) {
    if (u) await recordFailure(id);
    // 400, bukan 401: 401 dibaca client sebagai sesi habis.
    throw new HttpError(400, 'Kata sandi salah.', { password: 'Kata sandi salah. Coba lagi.' });
  }
  const conn = await db.pool.getConnection();
  try {
    await conn.beginTransaction();
    const [admins] = await conn.query("SELECT id FROM users WHERE role='admin' AND is_active=1 FOR UPDATE");
    if (admins.length <= 1 && admins[0]?.id === id) throw new HttpError(409, 'Kamu admin aktif terakhir. Angkat admin lain dulu sebelum menghapus akun ini.');
    const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM classes WHERE teacher_id=?', [id]);
    if (n) throw new HttpError(409, 'Kamu masih punya kelas. Hapus kelasmu dulu dari Dasbor Guru, atau hubungi admin.');
    // activity_logs tanpa foreign key; target log login berisi email.
    await conn.query("UPDATE activity_logs SET target=IF(action='login', NULL, target), user_id=NULL WHERE user_id=?", [id]);
    await conn.query('DELETE FROM users WHERE id=?', [id]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  res.status(204).end();
}));

export default router;
