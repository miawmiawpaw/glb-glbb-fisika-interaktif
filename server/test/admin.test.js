import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

let admin, guru, siswa, adminId, siswaId;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const mk = (id, role) => jwt.sign({ sub: id, role, name: 'x' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const EM = 'admin-uji-guru@glb.test';

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
  const u = await query('SELECT id, email FROM users');
  const id = (e) => u.find((x) => x.email === e).id;
  adminId = id('admin@glb.test'); siswaId = id('siswa@glb.test');
  admin = mk(adminId, 'admin'); guru = mk(id('guru@glb.test'), 'guru'); siswa = mk(siswaId, 'siswa');
});
afterAll(async () => {
  await query('UPDATE users SET is_active=1, role=? WHERE id=?', ['siswa', siswaId]);
  await query('UPDATE users SET is_active=1, role=? WHERE id=?', ['admin', adminId]);
  await query("DELETE FROM users WHERE email LIKE 'admin-uji-%'");
});

describe('otorisasi', () => {
  it('non-admin 403, tamu 401', async () => {
    expect((await request(app).get('/api/admin/users').set(auth(guru))).status).toBe(403);
    expect((await request(app).get('/api/admin/logs').set(auth(siswa))).status).toBe(403);
    expect((await request(app).get('/api/admin/users')).status).toBe(401);
  });
});

describe('pengguna', () => {
  it('cari q dan filter role, tanpa password_hash', async () => {
    const r = await request(app).get('/api/admin/users?q=guru@glb&role=guru').set(auth(admin));
    expect(r.status).toBe(200);
    expect(r.body.map((x) => x.email)).toContain('guru@glb.test');
    expect(r.body.every((x) => x.role === 'guru')).toBe(true);
    expect(JSON.stringify(r.body)).not.toMatch(/password/i);
    expect((await request(app).get('/api/admin/users?q=%25').set(auth(admin))).body).toEqual([]);
  });

  it('buat guru: terverifikasi, bisa langsung login; duplikat 409; validasi 400', async () => {
    const c = await request(app).post('/api/admin/users').set(auth(admin)).send({ name: 'Guru Uji', email: EM, password: 'Password123' });
    expect(c.status).toBe(201);
    const [u] = await query('SELECT role, is_verified, is_active FROM users WHERE email=?', [EM]);
    expect(u).toMatchObject({ role: 'guru', is_verified: 1, is_active: 1 });
    expect((await request(app).post('/api/auth/login').send({ email: EM, password: 'Password123' })).status).toBe(200);
    const d = await request(app).post('/api/admin/users').set(auth(admin)).send({ name: 'Guru Uji', email: EM, password: 'Password123' });
    expect(d.status).toBe(409);
    expect(d.body.fields.email).toBeTruthy();
    const b = await request(app).post('/api/admin/users').set(auth(admin)).send({ name: 'x', email: 'bad', password: '1' });
    expect(b.status).toBe(400);
    expect(Object.keys(b.body.fields).sort()).toEqual(['email', 'name', 'password']);
  });

  it('ubah peran & nonaktifkan menulis log; token lama ditolak; login ditolak', async () => {
    const tok = mk(siswaId, 'siswa');
    const r = await request(app).patch(`/api/admin/users/${siswaId}`).set(auth(admin)).send({ role: 'guru' });
    expect(r.status).toBe(200);
    expect((await request(app).get('/api/teacher/materials').set(auth(tok))).status).toBe(200); // peran DB dipakai
    const d = await request(app).patch(`/api/admin/users/${siswaId}`).set(auth(admin)).send({ isActive: false });
    expect(d.status).toBe(200);
    expect((await request(app).get('/api/teacher/materials').set(auth(tok))).status).toBe(401);
    const l = await request(app).post('/api/auth/login').send({ email: 'siswa@glb.test', password: 'Password123' });
    expect(l.status).toBe(403);
    const logs = await request(app).get('/api/admin/logs?limit=20').set(auth(admin));
    const t = logs.body.map((x) => `${x.action}|${x.target}`);
    expect(t).toContain(`role_change|user:${siswaId} siswa->guru`);
    expect(t).toContain(`account_deactivate|user:${siswaId}`);
    expect(logs.body[0].user.email).toBe('admin@glb.test');
    expect((await request(app).get('/api/admin/logs?action=login').set(auth(admin))).body.every((x) => x.action === 'login')).toBe(true);
    expect((await request(app).patch('/api/admin/users/999999').set(auth(admin)).send({ isActive: true })).status).toBe(404);
    expect((await request(app).patch(`/api/admin/users/${siswaId}`).set(auth(admin)).send({ role: 'dewa' })).status).toBe(400);
  });

  it('admin aktif terakhir tidak bisa dinonaktifkan/diturunkan', async () => {
    await query("UPDATE users SET is_active=0 WHERE role='admin' AND id<>?", [adminId]);
    const a = await request(app).patch(`/api/admin/users/${adminId}`).set(auth(admin)).send({ isActive: false });
    const b = await request(app).patch(`/api/admin/users/${adminId}`).set(auth(admin)).send({ role: 'guru' });
    expect([a.status, b.status]).toEqual([409, 409]);
    expect(a.body.error).toBe('Admin aktif terakhir tidak bisa dinonaktifkan atau diturunkan.');
  });
});
