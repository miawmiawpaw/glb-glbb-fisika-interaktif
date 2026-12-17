import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

let siswa, siswa2, guru;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const mk = (id, role) => jwt.sign({ sub: id, role, name: 'x' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const start = (t, quiz = 1) => request(app).post(`/api/quizzes/${quiz}/attempts`).set(auth(t));
const get = (t, id) => request(app).get(`/api/attempts/${id}`).set(auth(t));
const put = (t, id, answers) => request(app).put(`/api/attempts/${id}/answers`).set(auth(t)).send({ answers });
const submit = (t, id) => request(app).post(`/api/attempts/${id}/submit`).set(auth(t));
const expire = (id) => query('UPDATE attempts SET deadline_at = NOW() - INTERVAL 1 MINUTE WHERE id=?', [id]);

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
  const u = await query("SELECT id, email FROM users");
  const id = (e) => u.find((x) => x.email === e).id;
  siswa = mk(id('siswa@glb.test'), 'siswa');
  guru = mk(id('guru@glb.test'), 'guru');
  const r = await query("INSERT INTO users (name,email,password_hash,role,is_verified) VALUES ('S2','s2@x.test','x','siswa',1)");
  siswa2 = mk(r.insertId, 'siswa');
});
beforeEach(async () => {
  await query('DELETE FROM attempts');
  await query('UPDATE quizzes SET shuffle=0, max_attempts=3');
});

describe('akses & kebocoran kunci', () => {
  it('tanpa login 401; guru tidak boleh mulai 403', async () => {
    expect((await request(app).post('/api/quizzes/1/attempts')).status).toBe(401);
    expect((await request(app).get('/api/quizzes')).status).toBe(401);
    expect((await start(guru)).status).toBe(403);
  });
  it('kuis tak ada -> 404', async () => expect((await start(siswa, 999)).status).toBe(404));
  it('201, tanpa kunci/pembahasan sebelum submit (POST dan GET)', async () => {
    const r = await start(siswa);
    expect(r.status).toBe(201);
    expect(r.body.questions).toHaveLength(12);
    const expl = (await query('SELECT explanation FROM questions WHERE topic_id=1')).map((x) => x.explanation);
    for (const body of [r.body, (await get(siswa, r.body.id)).body]) {
      const s = JSON.stringify(body);
      expect(s).not.toContain('answer_key');
      expect(s).not.toContain('explanation');
      expect(s).not.toContain('tolerance');
      expect(s).not.toContain('isCorrect');
      for (const e of expl) expect(s).not.toContain(e);
      expect(typeof body.serverNow).toBe('string');
    }
  });
  it('siswa lain & guru -> 403 pada GET/PUT/submit', async () => {
    const id = (await start(siswa)).body.id;
    for (const t of [siswa2, guru]) {
      expect((await get(t, id)).status).toBe(403);
      const p = await put(t, id, { 1: 'a' });
      expect(p.status).toBe(403);
      expect(p.body.error).toBe('Anda tidak punya akses ke percobaan ini.');
      expect((await submit(t, id)).status).toBe(403);
    }
  });
});

describe('kesempatan', () => {
  it('attempt terbuka dipakai ulang; ke-4 -> 409', async () => {
    const a = await start(siswa);
    const again = await start(siswa);
    expect(again.status).toBe(200);
    expect(again.body.id).toBe(a.body.id);
    await submit(siswa, a.body.id);
    const b = await start(siswa);
    expect(b.status).toBe(201);
    await submit(siswa, b.body.id);
    const c = await start(siswa);
    await submit(siswa, c.body.id);
    const d = await start(siswa);
    expect(d.status).toBe(409);
    expect(d.body.error).toBe('Kesempatan mengerjakan kuis ini sudah habis.');
  });
  it('double-click paralel tidak melebihi max_attempts', async () => {
    await query('UPDATE quizzes SET max_attempts=1 WHERE id=1');
    const rs = await Promise.all([start(siswa), start(siswa), start(siswa)]);
    expect((await query('SELECT COUNT(*) c FROM attempts'))[0].c).toBe(1);
    expect(rs.every((r) => [200, 201].includes(r.status))).toBe(true);
  });
});

describe('simpan, submit, nilai', () => {
  it('PUT parsial lalu GET; submit memuat kunci & pembahasan & skor', async () => {
    const a = (await start(siswa)).body;
    const ok = await put(siswa, a.id, { 2: '60', 3: '25,0', 999: 'x' });
    expect(ok.status).toBe(200);
    expect(ok.body.ok).toBe(true);
    expect((await get(siswa, a.id)).body.answers).toMatchObject({ 2: '60', 3: '25,0' });
    expect((await put(siswa, a.id, { 2: 'x'.repeat(101) })).status).toBe(400);
    const s = await submit(siswa, a.id);
    expect(s.status).toBe(200);
    expect(s.body.score).toBe(17); // 2 dari 12
    expect(s.body.passed).toBe(false);
    expect(s.body.passScore).toBe(75);
    const r2 = s.body.results.find((r) => r.questionId === 2);
    expect(r2).toMatchObject({ isCorrect: true, correctAnswer: '60', answer: '60' });
    expect(r2.explanation).toContain('x = x0');
    expect((await put(siswa, a.id, { 2: '1' })).status).toBe(409);
    expect((await query('SELECT answer FROM attempt_answers WHERE attempt_id=? AND question_id=2', [a.id]))[0].answer).toBe('60');
    expect(s.body.results.every((r) => typeof r.isCorrect === 'boolean')).toBe(true);
    expect((await query('SELECT COUNT(*) c FROM attempt_answers WHERE attempt_id=? AND is_correct IS NULL', [a.id]))[0].c).toBe(0);
    const list = (await request(app).get('/api/quizzes?topic=glb').set(auth(siswa))).body;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: 1, questionCount: 12, attemptsUsed: 1, attemptsLeft: 2, bestScore: 17, openAttemptId: null });
  });
});

describe('deadline', () => {
  it('PUT setelah deadline -> 409 dan otomatis dinilai', async () => {
    const a = (await start(siswa)).body;
    await put(siswa, a.id, { 2: '60' });
    await expire(a.id);
    const p = await put(siswa, a.id, { 3: '25' });
    expect(p.status).toBe(409);
    expect(p.body.error).toBe('Waktu habis. Jawaban sudah dinilai otomatis.');
    const [row] = await query('SELECT submitted_at, score FROM attempts WHERE id=?', [a.id]);
    expect(row.submitted_at).not.toBeNull();
    expect(Number(row.score)).toBe(8);
  });
  it('GET attempt lewat deadline -> terkirim otomatis dengan skor & pembahasan', async () => {
    const a = (await start(siswa)).body;
    await put(siswa, a.id, { 2: '60', 3: '25' });
    await expire(a.id);
    const g = await get(siswa, a.id);
    expect(g.status).toBe(200);
    expect(g.body.score).toBe(17);
    expect(g.body.results[0].explanation).toBeTruthy();
  });
  it('submit setelah deadline mengembalikan hasil 200', async () => {
    const a = (await start(siswa)).body;
    await expire(a.id);
    const s = await submit(siswa, a.id);
    expect(s.status).toBe(200);
    expect(s.body.score).toBe(0);
  });
});

describe('shuffle', () => {
  it('urutan soal & opsi tersimpan, konsisten antar GET, jawaban tetap dinilai benar', async () => {
    await query('UPDATE quizzes SET shuffle=1 WHERE id=1');
    const a = (await start(siswa)).body;
    const ids = a.questions.map((q) => q.id);
    expect([...ids].sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const g = (await get(siswa, a.id)).body;
    expect(g.questions).toEqual(a.questions);
    const [row] = await query('SELECT question_order FROM attempts WHERE id=?', [a.id]);
    expect(JSON.parse(row.question_order)).toHaveLength(12);
    // opsi hanya berpindah tempat
    const mcq = a.questions.find((q) => q.id === 1);
    expect(mcq.options.map((o) => o.id).sort()).toEqual(['a', 'b', 'c', 'd']);
    await put(siswa, a.id, { 1: 'a' });
    const s = await submit(siswa, a.id);
    expect(s.body.results.find((r) => r.questionId === 1).isCorrect).toBe(true);
    expect(s.body.results.map((r) => r.questionId)).toEqual(ids);
  });
  it('tanpa shuffle urutan sesuai sort', async () => {
    const a = (await start(siswa)).body;
    expect(a.questions.map((q) => q.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(a.questions[0].options.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});
