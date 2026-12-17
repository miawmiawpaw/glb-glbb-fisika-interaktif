import request from 'supertest';
import jwt from 'jsonwebtoken';
import ExcelJS from 'exceljs';
import { describe, it, expect, beforeAll } from 'vitest';

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

let guru, guru2, admin, siswa, siswaId, s2Id, cls;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const mk = (id, role) => jwt.sign({ sub: id, role, name: 'x' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const bin = (res, cb) => { const c = []; res.on('data', (d) => c.push(d)); res.on('end', () => cb(null, Buffer.concat(c))); };

async function attempt(userId, quizId, score, wrongQ = []) {
  const r = await query('INSERT INTO attempts (quiz_id,user_id,started_at,deadline_at,submitted_at,score) VALUES (?,?,NOW(),NOW(),NOW(),?)', [quizId, userId, score]);
  for (const q of [1, 2, 3]) {
    await query('INSERT INTO attempt_answers (attempt_id,question_id,question_snapshot,answer,is_correct) VALUES (?,?,?,?,?)',
      [r.insertId, q, JSON.stringify({ id: q, prompt: `Soal ${q}` }), 'x', wrongQ.includes(q) ? 0 : 1]);
  }
}

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
  const u = await query('SELECT id, email FROM users');
  const id = (e) => u.find((x) => x.email === e).id;
  guru = mk(id('guru@glb.test'), 'guru');
  admin = mk(id('admin@glb.test'), 'admin');
  siswaId = id('siswa@glb.test');
  siswa = mk(siswaId, 'siswa');
  s2Id = (await query("INSERT INTO users (name,email,password_hash,role,is_verified) VALUES ('Dua','dua@x.test','x','siswa',1)")).insertId;
  const g2 = (await query("INSERT INTO users (name,email,password_hash,role,is_verified) VALUES ('G2','g2@x.test','x','guru',1)")).insertId;
  guru2 = mk(g2, 'guru');
});

describe('kelas', () => {
  it('buat kelas: kode 6 karakter unik; validasi nama', async () => {
    expect((await request(app).post('/api/classes').set(auth(guru)).send({ name: 'x' })).status).toBe(400);
    expect((await request(app).post('/api/classes').set(auth(siswa)).send({ name: 'Kelas A' })).status).toBe(403);
    const a = await request(app).post('/api/classes').set(auth(guru)).send({ name: 'Kelas A' });
    const b = await request(app).post('/api/classes').set(auth(guru)).send({ name: 'Kelas B' });
    expect(a.status).toBe(201);
    expect(a.body.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(a.body.code).not.toBe(b.body.code);
    cls = a.body;
    const list = await request(app).get('/api/classes').set(auth(guru));
    expect(list.body.find((c) => c.id === cls.id)).toMatchObject({ name: 'Kelas A', isActive: true, memberCount: 0 });
  });
  it('join: aktif 200 (idempoten, case-insensitive), nonaktif/ngawur 404', async () => {
    const j = (code, t = siswa) => request(app).post('/api/classes/join').set(auth(t)).send({ code });
    const r = await j(` ${cls.code.toLowerCase()} `);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ classId: cls.id, name: 'Kelas A' });
    expect((await j(cls.code)).status).toBe(200);
    expect((await j('ZZZZZZ')).status).toBe(404);
    expect((await j(cls.code, guru)).status).toBe(403);
    await request(app).patch(`/api/classes/${cls.id}`).set(auth(guru)).send({ isActive: false });
    const bad = await j(cls.code, mk(s2Id, 'siswa'));
    expect(bad.status).toBe(404);
    expect(bad.body.error).toBe('Kode kelas tidak ditemukan atau tidak aktif.');
    await request(app).patch(`/api/classes/${cls.id}`).set(auth(guru)).send({ isActive: true });
    expect((await j(cls.code, mk(s2Id, 'siswa'))).status).toBe(200);
    const mine = await request(app).get('/api/me/classes').set(auth(siswa));
    expect(mine.body).toEqual([{ id: cls.id, name: 'Kelas A', teacherName: expect.any(String) }]);
  });
});

describe('rekap', () => {
  const recap = (t) => request(app).get(`/api/classes/${cls.id}/recap`).set(auth(t));
  it('guru lain & siswa 403', async () => {
    const r = await recap(guru2);
    expect(r.status).toBe(403);
    expect(r.body.error).toBe('Hanya guru pemilik kelas yang dapat melihat rekap ini.');
    expect((await recap(siswa)).status).toBe(403);
    expect((await request(app).get(`/api/classes/${cls.id}/recap.xlsx`).set(auth(guru2))).status).toBe(403);
  });
  it('admin juga 403 untuk rekap dan Excel (hanya guru pemilik)', async () => {
    const r = await recap(admin);
    expect(r.status).toBe(403);
    expect(r.body.error).toBe('Hanya guru pemilik kelas yang dapat melihat rekap ini.');
    expect((await request(app).get(`/api/classes/${cls.id}/recap.xlsx`).set(auth(admin))).status).toBe(403);
  });
  it('agregasi nilai tertinggi, ringkasan, mostMissed top 3', async () => {
    await query('DELETE FROM attempts');
    await attempt(siswaId, 1, 50, [1, 2, 3]);
    await attempt(siswaId, 1, 100);
    await attempt(s2Id, 1, 60, [1, 2]);
    // siswa di luar kelas tidak boleh muncul
    await attempt(1, 1, 10, [1, 2, 3]);
    const r = await recap(guru);
    expect(r.status).toBe(200);
    expect(r.body.class).toEqual({ id: cls.id, name: 'Kelas A', code: cls.code });
    expect(r.body.students).toHaveLength(2);
    const s = r.body.students.find((x) => x.email === 'siswa@glb.test');
    expect(s.scores[1]).toBe(100);
    expect(s.scores[2]).toBeNull();
    expect(r.body.summary[1]).toEqual({ avg: 80, max: 100, min: 60, passPct: 50, attemptedCount: 2 });
    expect(r.body.summary[2].avg).toBeNull();
    expect(r.body.mostMissed[1].map((m) => [m.questionId, m.wrongCount])).toEqual([[1, 2], [2, 2], [3, 1]]);
    expect(r.body.mostMissed[1][0]).toMatchObject({ prompt: 'Soal 1', attemptCount: 3 });
  });
  it('xlsx: content-type dan baris = anggota + header', async () => {
    const r = await request(app).get(`/api/classes/${cls.id}/recap.xlsx`).set(auth(guru)).buffer().parse(bin);
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toContain('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(r.headers['content-disposition']).toContain(`rekap-${cls.code}.xlsx`);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(r.body);
    expect(wb.getWorksheet('Rekap').actualRowCount).toBe(3);
    expect(wb.getWorksheet('Ringkasan')).toBeTruthy();
  });
  it('PATCH: non-pemilik 403, isActive wajib boolean', async () => {
    const p = (t, body) => request(app).patch(`/api/classes/${cls.id}`).set(auth(t)).send(body);
    const r = await p(guru2, { name: 'Curian' });
    expect(r.status).toBe(403);
    expect(r.body.error).toBe('Kamu tidak punya akses ke kelas ini.');
    for (const isActive of ['false', 0, null]) {
      const b = await p(guru, { isActive });
      expect(b.status).toBe(400);
      expect(b.body.error).toBe('isActive harus true/false.');
    }
  });
  it('attempt kedaluwarsa dinilai saat rekap & xlsx dibuka', async () => {
    const quizId = (await query("INSERT INTO quizzes (topic_id, title, time_limit_sec, class_id, created_by) SELECT topic_id, 'Kuis kelas', 600, ?, created_by FROM quizzes WHERE id=1", [cls.id])).insertId;
    await query('INSERT INTO quiz_questions (quiz_id, question_id, sort) SELECT ?, question_id, sort FROM quiz_questions WHERE quiz_id=1', [quizId]);
    const expireOne = async (t) => {
      const s = await request(app).post(`/api/quizzes/${quizId}/attempts`).set(auth(t));
      expect(s.status).toBe(201);
      const rows = await query('SELECT question_id, question_snapshot FROM attempt_answers WHERE attempt_id=?', [s.body.id]);
      const answers = Object.fromEntries(rows.map((x) => [x.question_id, String(JSON.parse(x.question_snapshot).answer_key)]));
      expect((await request(app).put(`/api/attempts/${s.body.id}/answers`).set(auth(t)).send({ answers })).status).toBe(200);
      await query('UPDATE attempts SET deadline_at = NOW() - INTERVAL 1 MINUTE WHERE id=?', [s.body.id]);
    };
    await expireOne(siswa);
    const r = await recap(guru);
    expect(r.status).toBe(200);
    expect(r.body.students.find((x) => x.id === siswaId).scores[quizId]).toBe(100);
    await expireOne(mk(s2Id, 'siswa'));
    const x = await request(app).get(`/api/classes/${cls.id}/recap.xlsx`).set(auth(guru)).buffer().parse(bin);
    expect(x.status).toBe(200);
    const [a] = await query('SELECT score FROM attempts WHERE quiz_id=? AND user_id=?', [quizId, s2Id]);
    expect(Number(a.score)).toBe(100);
  });
  it('kelas yang masih punya kuis tidak bisa dihapus', async () => {
    const r = await request(app).delete(`/api/classes/${cls.id}`).set(auth(guru));
    expect(r.status).toBe(409);
    expect(r.body.error).toBe('Kelas ini masih punya kuis. Hapus atau pindahkan kuisnya dulu.');
    expect(await query('SELECT id FROM classes WHERE id=?', [cls.id])).toHaveLength(1);
    expect(await query('SELECT id FROM quizzes WHERE class_id=?', [cls.id])).toHaveLength(1);
    await query('DELETE FROM attempts');
    await query('DELETE FROM quizzes WHERE class_id=?', [cls.id]);
  });
  it('hapus kelas oleh pemilik', async () => {
    expect((await request(app).delete(`/api/classes/${cls.id}`).set(auth(guru2))).status).toBe(403);
    expect((await request(app).delete(`/api/classes/${cls.id}`).set(auth(guru))).status).toBe(204);
  });
});
