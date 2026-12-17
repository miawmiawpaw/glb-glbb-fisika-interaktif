import request from 'supertest';
import { describe, it, expect, beforeAll, vi, afterEach } from 'vitest';

vi.mock('../src/mail.js', () => ({ sendMail: vi.fn(async () => {}) }));
const { sendMail } = await import('../src/mail.js');
const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { default: db, query } = await import('../src/db.js');

const post = (path, body, token) => {
  const r = request(app).post(`/api${path}`).send(body);
  return token ? r.set('Authorization', `Bearer ${token}`) : r;
};
const login = (email, password = 'Password123') => post('/auth/login', { email, password });
const token = async (email, password) => (await login(email, password)).body.token;
const reg = (email, password = 'Rahasia123') => post('/auth/register', { name: 'Uji', email, password, guardianConsent: true });
const delMe = (t, body) => request(app).delete('/api/auth/me').set('Authorization', `Bearer ${t}`).send(body);

beforeAll(() => migrate(process.env.DB_NAME));
afterEach(() => vi.restoreAllMocks());

describe('requireAuth', () => {
  it('error DB -> 500, token rusak -> 401', async () => {
    const t = await token('siswa@glb.test');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const spy = vi.spyOn(db.pool, 'query').mockRejectedValueOnce(new Error('db mati'));
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${t}`)).status).toBe(500);
    spy.mockRestore();
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer rusak')).status).toBe(401);
  });
});

describe('admin', () => {
  it('PATCH /users/abc -> 404', async () => {
    const t = await token('admin@glb.test');
    const r = await request(app).patch('/api/admin/users/abc').set('Authorization', `Bearer ${t}`).send({ isActive: false });
    expect(r.status).toBe(404);
  });
  it('create bersamaan dengan email sama -> 201 + 409', async () => {
    const t = await token('admin@glb.test');
    const mk = () => post('/admin/users', { name: 'Guru B', email: 'kembar-guru@x.test', password: 'Rahasia123' }, t);
    expect((await Promise.all([mk(), mk()])).map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it('sandi > 72 byte -> 400', async () => {
    const r = await post('/admin/users', { name: 'Guru C', email: 'panjang@x.test', password: 'a'.repeat(73) }, await token('admin@glb.test'));
    expect(r.status).toBe(400);
    expect(r.body.fields.password).toContain('72');
  });
});

describe('register & reset', () => {
  it('register bersamaan dengan email sama -> 201 + 409', async () => {
    const rs = await Promise.all([reg('kembar@x.test'), reg('kembar@x.test')]);
    expect(rs.map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it('sandi dihitung dalam byte: 72 boleh, 73 dan 37 huruf 2-byte ditolak', async () => {
    expect((await reg('p73@x.test', 'a'.repeat(73))).status).toBe(400);
    expect((await reg('p2b@x.test', 'é'.repeat(37))).status).toBe(400);
    expect((await reg('p72@x.test', 'a'.repeat(72))).status).toBe(201);
  });
  it('reset berhasil -> akun ikut terverifikasi', async () => {
    await reg('macet@x.test');
    expect((await login('macet@x.test', 'Rahasia123')).status).toBe(403);
    await post('/auth/forgot', { email: 'macet@x.test' });
    const raw = /token=([0-9a-f]+)/.exec(sendMail.mock.calls.at(-1)[0].html)[1];
    expect((await post('/auth/reset', { token: raw, password: 'BaruSekali1' })).status).toBe(200);
    expect((await login('macet@x.test', 'BaruSekali1')).status).toBe(200);
  });
});

describe('DELETE /api/auth/me', () => {
  it('tanpa login -> 401', async () => {
    expect((await request(app).delete('/api/auth/me').send({ password: 'x' })).status).toBe(401);
  });
  it('sandi salah/kosong -> 400, akun tetap ada', async () => {
    const t = await token('siswa@glb.test');
    for (const body of [{}, { password: 'salah-salah' }]) {
      const r = await delMe(t, body);
      expect(r.status).toBe(400);
      expect(r.body.fields.password).toBeTruthy();
    }
    expect(await query("SELECT id FROM users WHERE email='siswa@glb.test'")).toHaveLength(1);
  });
  it('tebakan sandi berulang mengunci -> 423', async () => {
    await reg('tebak@x.test');
    await query("UPDATE users SET is_verified=1 WHERE email='tebak@x.test'");
    const t = await token('tebak@x.test', 'Rahasia123');
    for (let i = 0; i < 5; i++) expect((await delMe(t, { password: 'salah-salah' })).status).toBe(400);
    expect((await delMe(t, { password: 'Rahasia123' })).status).toBe(423);
  });
  it('sandi benar -> user, progres, attempt, keanggotaan, token terhapus; email di log dikosongkan', async () => {
    const t = await token('siswa@glb.test');
    const [{ id }] = await query("SELECT id FROM users WHERE email='siswa@glb.test'");
    const [m] = await query('SELECT id FROM materials LIMIT 1');
    await query('INSERT IGNORE INTO progress (user_id, material_id) VALUES (?, ?)', [id, m.id]);
    await post('/auth/forgot', { email: 'siswa@glb.test' });
    expect((await delMe(t, { password: 'Password123' })).status).toBe(204);
    expect(await query('SELECT id FROM users WHERE id=?', [id])).toHaveLength(0);
    for (const tb of ['progress', 'attempts', 'class_members', 'auth_tokens'])
      expect(await query(`SELECT 1 FROM ${tb} WHERE user_id=?`, [id])).toHaveLength(0);
    expect(await query("SELECT id FROM activity_logs WHERE user_id=? OR target='siswa@glb.test'", [id])).toHaveLength(0);
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${t}`)).status).toBe(401);
  });
  it('guru yang masih punya kelas -> 409', async () => {
    const [g] = await query("SELECT id FROM users WHERE email='guru@glb.test'");
    await query("INSERT INTO classes (name, code, teacher_id) VALUES ('X', 'ZZZZ22', ?)", [g.id]);
    expect((await delMe(await token('guru@glb.test'), { password: 'Password123' })).status).toBe(409);
  });
  it('admin aktif terakhir -> 409', async () => {
    expect((await delMe(await token('admin@glb.test'), { password: 'Password123' })).status).toBe(409);
  });
});

describe('validasi route tulis guru', () => {
  let t, topicId;
  beforeAll(async () => {
    t = await token('guru@glb.test');
    [{ id: topicId }] = await query('SELECT id FROM topics LIMIT 1');
  });
  const q = (o) => post('/teacher/questions', { topicId, type: 'mc', prompt: 'Berapa?', explanation: 'Karena.', answerKey: 'a', options: [{ id: 'a', text: 'satu' }, { id: 'b', text: 'dua' }], ...o }, t);
  it('prompt berisi <script> tersimpan apa adanya sebagai teks', async () => {
    const prompt = '<script>alert(1)</script> berapa v?';
    const r = await q({ prompt });
    expect(r.status).toBe(201);
    expect((await query('SELECT prompt FROM questions WHERE id=?', [r.body.id]))[0].prompt).toBe(prompt);
  });
  it('pembahasan & teks pilihan terlalu panjang -> 400', async () => {
    expect((await q({ explanation: 'x'.repeat(5001) })).body.fields?.explanation).toBeTruthy();
    expect((await q({ options: [{ id: 'a', text: 'x'.repeat(1001) }, { id: 'b', text: 'dua' }] })).body.fields?.options).toBeTruthy();
    expect((await q({ answerKey: 'x'.repeat(101), options: [{ id: 'x'.repeat(101), text: 'satu' }, { id: 'b', text: 'dua' }] })).body.fields?.options).toBeTruthy();
  });
  it('topicId materi bukan bilangan bulat -> 400', async () => {
    for (const bad of [{ id: 1 }, [1, 2], 'abc']) {
      const r = await post('/teacher/materials', { topicId: bad, title: 'Uji', sections: [{ heading: 'a' }] }, t);
      expect(r.status).toBe(400);
      expect(r.body.fields.topicId).toBeTruthy();
    }
  });
  it('alt media terlalu panjang -> 400', async () => {
    const r = await post('/teacher/materials', { topicId, title: 'Uji', sections: [{ heading: 'a', media: [{ type: 'image', url: '/uploads/a.png', alt: 'x'.repeat(501) }] }] }, t);
    expect(r.status).toBe(400);
  });
});
