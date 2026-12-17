import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeAll, vi } from 'vitest';

vi.mock('../src/mail.js', () => ({ sendMail: vi.fn(async () => {}) }));
const { sendMail } = await import('../src/mail.js');
const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

const tokenFrom = (call) => /token=([0-9a-f]+)/.exec(call[0].html)[1];
const lastMail = () => sendMail.mock.calls.at(-1);
const reg = (o = {}) =>
  request(app).post('/api/auth/register').send({ name: 'Budi', email: 'budi@x.test', password: 'Rahasia123', guardianConsent: true, ...o });
const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
});

describe('register', () => {
  it('email invalid / password 7 karakter -> 400 dengan fields', async () => {
    const a = await reg({ email: 'bukan-email' });
    expect(a.status).toBe(400);
    expect(a.body.fields.email).toBeTruthy();
    const b = await reg({ password: '1234567' });
    expect(b.status).toBe(400);
    expect(b.body.fields.password).toBe('Kata sandi minimal 8 karakter.');
  });
  it('tanpa guardianConsent -> 400', async () => {
    const r = await reg({ guardianConsent: false });
    expect(r.status).toBe(400);
    expect(r.body.fields.guardianConsent).toBeTruthy();
  });
  it('sukses -> 201, email terkirim, login sebelum verify 403, verify lalu login 200', async () => {
    sendMail.mockClear();
    const r = await reg();
    expect(r.status).toBe(201);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(lastMail()[0].to).toBe('budi@x.test');
    const l = await login('budi@x.test', 'Rahasia123');
    expect(l.status).toBe(403);
    expect(l.body.error).toContain('Akun belum diverifikasi');
    expect((await reg()).status).toBe(409);
    const raw = tokenFrom(lastMail());
    expect((await request(app).post('/api/auth/verify').send({ token: raw })).status).toBe(200);
    const ok = await login('budi@x.test', 'Rahasia123');
    expect(ok.status).toBe(200);
    const p = jwt.verify(ok.body.token, process.env.JWT_SECRET);
    expect(p.role).toBe('siswa');
    expect(ok.body.user.email).toBe('budi@x.test');
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ok.body.token}`);
    expect(me.body).toMatchObject({ name: 'Budi', email: 'budi@x.test', role: 'siswa' });
    // token tidak bisa dipakai dua kali
    expect((await request(app).post('/api/auth/verify').send({ token: raw })).status).toBe(400);
  });
  it('token verifikasi kedaluwarsa -> 400', async () => {
    sendMail.mockClear();
    await reg({ email: 'tua@x.test' });
    const raw = tokenFrom(lastMail());
    await query("UPDATE auth_tokens SET expires_at = NOW() - INTERVAL 1 MINUTE WHERE type='verify' AND user_id=(SELECT id FROM users WHERE email='tua@x.test')");
    const r = await request(app).post('/api/auth/verify').send({ token: raw });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Tautan tidak valid atau sudah kedaluwarsa.');
  });
});

describe('login', () => {
  it('5 salah beruntun -> percobaan ke-6 benar tetap 423', async () => {
    for (let i = 0; i < 5; i++) expect((await login('siswa@glb.test', 'salah-salah')).status).toBe(401);
    const r = await login('siswa@glb.test', 'Password123');
    expect(r.status).toBe(423);
    expect(r.body.error).toContain('Coba lagi dalam 15 menit');
  });
  it('10 tebakan salah paralel tetap mengunci akun', async () => {
    const rs = await Promise.all(Array.from({ length: 10 }, () => login('admin@glb.test', 'salah-salah')));
    expect(rs.every((r) => r.status === 401 || r.status === 423)).toBe(true);
    const r = await login('admin@glb.test', 'Password123');
    expect(r.status).toBe(423);
  });
  it('email tak dikenal -> 401', async () => {
    expect((await login('nobody@x.test', 'Password123')).status).toBe(401);
  });
});

describe('forgot/reset', () => {
  it('forgot selalu 200; reset sekali pakai; sandi baru berlaku', async () => {
    sendMail.mockClear();
    const none = await request(app).post('/api/auth/forgot').send({ email: 'nobody@x.test' });
    expect(none.status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
    expect((await request(app).post('/api/auth/forgot').send({ email: 'guru@glb.test' })).body).toEqual({ ok: true });
    const raw = tokenFrom(lastMail());
    expect((await request(app).post('/api/auth/reset').send({ token: raw, password: 'pendek' })).status).toBe(400);
    expect((await request(app).post('/api/auth/reset').send({ token: raw, password: 'SandiBaru99' })).status).toBe(200);
    expect((await login('guru@glb.test', 'SandiBaru99')).status).toBe(200);
    expect((await request(app).post('/api/auth/reset').send({ token: raw, password: 'SandiLain99' })).status).toBe(400);
  });
});
