import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

let siswa, siswa2, guru, mat, draft;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const mk = (id, role) => jwt.sign({ sub: id, role, name: 'x' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const get = (t, path = '/progress') => request(app).get(`/api${path}`).set(auth(t));
const put = (t, body) => request(app).put('/api/progress').set(auth(t)).send(body);

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
  const u = await query('SELECT id, email FROM users');
  const id = (e) => u.find((x) => x.email === e).id;
  siswa = mk(id('siswa@glb.test'), 'siswa');
  guru = mk(id('guru@glb.test'), 'guru');
  siswa2 = mk((await query("INSERT INTO users (name,email,password_hash,role,is_verified) VALUES ('S2','s2@x.test','x','siswa',1)")).insertId, 'siswa');
  const sec = JSON.stringify([{ heading: 'a' }, { heading: 'b' }, { heading: 'c' }]);
  mat = (await query("INSERT INTO materials (topic_id,title,sections,status) VALUES (1,'M',?,'published')", [sec])).insertId;
  draft = (await query("INSERT INTO materials (topic_id,title,sections,status) VALUES (1,'D',?,'draft')", [sec])).insertId;
});
beforeEach(async () => {
  await query('DELETE FROM progress');
  await query('DELETE FROM attempts');
});

describe('/api/progress', () => {
  it('tanpa login 401; guru 403', async () => {
    expect((await request(app).get('/api/progress')).status).toBe(401);
    expect((await request(app).put('/api/progress')).status).toBe(401);
    expect((await get(guru)).status).toBe(403);
    expect((await put(guru, { materialId: mat, lastSection: 0 })).status).toBe(403);
  });
  it('simpan & baca bagian terakhir', async () => {
    const r = await put(siswa, { materialId: mat, lastSection: 1 });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ materialId: mat, title: 'M', topicSlug: expect.any(String), lastSection: 1, completedAt: null });
    expect((await get(siswa)).body).toEqual([r.body]);
  });
  it('selesai bersifat tetap', async () => {
    const done = await put(siswa, { materialId: mat, lastSection: 2, completed: true });
    expect(done.body.completedAt).toEqual(expect.any(String));
    const back = await put(siswa, { materialId: mat, lastSection: 0, completed: false });
    expect(back.body).toEqual({ ...done.body, lastSection: 0 });
  });
  it('hanya milik sendiri; userId di body diabaikan', async () => {
    await put(siswa, { materialId: mat, lastSection: 1, userId: 999 });
    expect((await get(siswa2)).body).toEqual([]);
  });
  it('materi draft/tak ada -> 404, dan draft tidak tampil', async () => {
    expect((await put(siswa, { materialId: draft, lastSection: 0 })).status).toBe(404);
    expect((await put(siswa, { materialId: 999999, lastSection: 0 })).status).toBe(404);
    await put(siswa, { materialId: mat, lastSection: 0 });
    await query("UPDATE materials SET status='draft' WHERE id=?", [mat]);
    expect((await get(siswa)).body).toEqual([]);
    await query("UPDATE materials SET status='published' WHERE id=?", [mat]);
  });
  it.each([
    [{ lastSection: 0 }], [{ materialId: 'abc', lastSection: 0 }], [{ materialId: 'MAT' }],
    [{ materialId: 'MAT', lastSection: -1 }], [{ materialId: 'MAT', lastSection: 3 }],
    [{ materialId: 'MAT', lastSection: 1.5 }], [{ materialId: 'MAT', lastSection: 0, completed: 'ya' }],
  ])('input tidak valid -> 400 %j', async (b) => {
    const r = await put(siswa, { ...b, ...(b.materialId === 'MAT' && { materialId: mat }) });
    expect(r.status).toBe(400);
  });
});

describe('/api/me/history', () => {
  const attempt = (submitted, deadline) => query(
    `INSERT INTO attempts (quiz_id, user_id, started_at, deadline_at, submitted_at, score, question_order)
     SELECT 1, id, NOW(), ${deadline}, ${submitted}, ${submitted === 'NULL' ? 'NULL' : 80}, '[]' FROM users WHERE email='siswa@glb.test'`).then((r) => r.insertId);

  it('tanpa login 401; guru 403', async () => {
    expect((await request(app).get('/api/me/history')).status).toBe(401);
    expect((await get(guru, '/me/history')).status).toBe(403);
  });
  it('hanya attempt terkumpul milik sendiri', async () => {
    const id = await attempt('NOW()', 'NOW()');
    await attempt('NULL', 'NOW() + INTERVAL 10 MINUTE');
    const r = await get(siswa, '/me/history');
    expect(r.status).toBe(200);
    expect(r.body).toEqual([{
      attemptId: id, quizId: 1, title: expect.any(String), topicSlug: expect.any(String), score: 80,
      passScore: 75, passed: true, startedAt: expect.any(String), submittedAt: expect.any(String),
    }]);
    expect((await get(siswa2, '/me/history')).body).toEqual([]);
  });
  it('attempt kedaluwarsa dinilai dulu lalu tampil', async () => {
    const id = await attempt('NULL', 'NOW() - INTERVAL 1 MINUTE');
    const r = await get(siswa, '/me/history');
    expect(r.body).toMatchObject([{ attemptId: id, score: 0, passed: false }]);
  });
});
