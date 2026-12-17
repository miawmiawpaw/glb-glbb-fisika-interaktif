import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

let guru, guru2, siswa, siswaId, guruId, quizId;
const created = { q: [], quiz: [], cls: [] };
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const mk = (id, role) => jwt.sign({ sub: id, role, name: 'x' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const api = (m, p, t, b) => request(app)[m](`/api${p}`).set(auth(t)).send(b);
const mc = (o = {}) => ({ topicId: 1, type: 'mc', prompt: 'Soal uji bank?', options: [{ text: 'Satu' }, { text: 'Dua' }], answerKey: 'b', explanation: 'Karena dua.', ...o });
const num = (o = {}) => ({ topicId: 1, type: 'numeric', prompt: 'Hitung nilai x?', answerKey: '2,5', explanation: 'Dibagi.', ...o });
const mkQ = async (b) => { const r = await api('post', '/teacher/questions', guru, b); created.q.push(r.body.id); return r.body.id; };
const quizBody = (ids, o = {}) => ({ topicId: 1, title: 'Kuis Uji Bank', timeLimitSec: 300, maxAttempts: 2, passScore: 60, shuffle: true, classId: null, questionIds: ids, ...o });

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
  const u = await query('SELECT id, email FROM users');
  const id = (e) => u.find((x) => x.email === e).id;
  guruId = id('guru@glb.test');
  guru = mk(guruId, 'guru');
  siswaId = id('siswa@glb.test');
  siswa = mk(siswaId, 'siswa');
  const r = await query("INSERT INTO users (name,email,password_hash,role,is_verified) VALUES ('G2','g2@bank.test','x','guru',1)");
  guru2 = mk(r.insertId, 'guru');
});
afterAll(async () => {
  await query('DELETE FROM attempts WHERE quiz_id IN (SELECT id FROM quizzes WHERE title LIKE ?)', ['%Uji Bank%']);
  await query('DELETE FROM quizzes WHERE title LIKE ?', ['%Uji Bank%']);
  await query('DELETE FROM classes WHERE name LIKE ?', ['%Uji Bank%']);
  await query("DELETE FROM questions WHERE prompt LIKE '%uji bank%' OR prompt LIKE 'Hitung nilai x%'");
  await query("DELETE FROM users WHERE email='g2@bank.test'");
});

describe('kunci numerik kecil', () => {
  it('koma desimal diubah titik, tidak jadi notasi ilmiah', async () => {
    const r = await api('post', '/teacher/questions', guru, num({ answerKey: '0,0000001' }));
    expect(r.status).toBe(201);
    created.q.push(r.body.id);
    const [row] = await query('SELECT answer_key FROM questions WHERE id=?', [r.body.id]);
    expect(row.answer_key).toBe('0.0000001');
  });
});

describe('otorisasi', () => {
  it('siswa 403, tamu 401', async () => {
    expect((await api('get', '/teacher/questions', siswa)).status).toBe(403);
    expect((await api('get', '/teacher/quizzes', siswa)).status).toBe(403);
    expect((await request(app).get('/api/teacher/questions')).status).toBe(401);
  });
});

describe('validasi soal', () => {
  it('tanpa explanation / answerKey -> 400', async () => {
    const a = await api('post', '/teacher/questions', guru, mc({ explanation: '  ' }));
    expect(a.status).toBe(400);
    expect(a.body.fields.explanation).toBe('Pembahasan wajib diisi.');
    const b = await api('post', '/teacher/questions', guru, mc({ answerKey: '' }));
    expect(b.body.fields.answerKey).toBe('Kunci jawaban wajib diisi.');
    expect((await api('post', '/teacher/questions', guru, num({ answerKey: undefined }))).status).toBe(400);
  });
  it('prompt pendek, opsi kurang, kunci bukan opsi, kunci numerik bukan angka, toleransi di luar rentang', async () => {
    expect((await api('post', '/teacher/questions', guru, mc({ prompt: 'ab' }))).body.fields.prompt).toBeTruthy();
    expect((await api('post', '/teacher/questions', guru, mc({ options: [{ text: 'a' }] }))).body.fields.options).toBeTruthy();
    expect((await api('post', '/teacher/questions', guru, mc({ answerKey: 'z' }))).body.fields.answerKey).toBeTruthy();
    expect((await api('post', '/teacher/questions', guru, mc({ options: [{ id: 'a', text: 'x' }, { id: 'a', text: 'y' }] }))).body.fields.options).toBeTruthy();
    expect((await api('post', '/teacher/questions', guru, num({ answerKey: 'abc' }))).body.fields.answerKey).toBeTruthy();
    expect((await api('post', '/teacher/questions', guru, num({ tolerancePct: 51 }))).body.fields.tolerancePct).toBeTruthy();
  });
  it('201: id opsi dibuat server, kunci numerik dinormalisasi, toleransi bawaan 1', async () => {
    const m = await mkQ(mc());
    const n = await mkQ(num());
    const list = (await api('get', '/teacher/questions?topic=glb', guru)).body;
    const qm = list.find((x) => x.id === m), qn = list.find((x) => x.id === n);
    expect(qm.options).toEqual([{ id: 'a', text: 'Satu' }, { id: 'b', text: 'Dua' }]);
    expect(qm.topicSlug).toBe('glb');
    expect(qn.answerKey).toBe('2.5');
    expect(qn.tolerancePct).toBe(1);
    expect(qn.usedInAttempts).toBe(false);
    const raw = (await query('SELECT options FROM questions WHERE id=?', [m]))[0].options;
    expect(raw).not.toMatch(/correct/i);
  });
});

describe('kuis', () => {
  it('buat, daftar, ubah, validasi', async () => {
    const q1 = await mkQ(mc()), q2 = await mkQ(num({ tolerancePct: 5 }));
    expect((await api('post', '/teacher/quizzes', guru, quizBody([]))).body.fields.questionIds).toBeTruthy();
    expect((await api('post', '/teacher/quizzes', guru, quizBody([q1], { timeLimitSec: 10 }))).body.fields.timeLimitSec).toBeTruthy();
    expect((await api('post', '/teacher/quizzes', guru, quizBody([q1], { classId: 99999 }))).body.fields.classId).toBeTruthy();
    const r = await api('post', '/teacher/quizzes', guru, quizBody([q1, q2]));
    expect(r.status).toBe(201);
    created.quiz.push(r.body.id);
    const qz = (await api('get', '/teacher/quizzes', guru)).body.find((x) => x.id === r.body.id);
    expect(qz).toMatchObject({ timeLimitSec: 300, maxAttempts: 2, passScore: 60, shuffle: true, classId: null, questionIds: [q1, q2], topicSlug: 'glb' });
    expect((await query('SELECT tolerance_pct FROM questions WHERE id=?', [q2]))[0].tolerance_pct).toBe('5.00');
    const u = await api('put', `/teacher/quizzes/${r.body.id}`, guru, quizBody([q2], { shuffle: false, passScore: 80 }));
    expect(u.status).toBe(200);
    const qz2 = (await api('get', '/teacher/quizzes', guru)).body.find((x) => x.id === r.body.id);
    expect(qz2).toMatchObject({ questionIds: [q2], shuffle: false, passScore: 80 });
  });
  it('classId milik guru lain ditolak; milik sendiri diterima', async () => {
    const q1 = await mkQ(mc());
    const c = await query("INSERT INTO classes (name, code, teacher_id) VALUES ('Kelas Uji Bank', 'UJB001', ?)", [guruId]);
    created.cls.push(c.insertId);
    expect((await api('post', '/teacher/quizzes', guru2, quizBody([q1], { classId: c.insertId }))).status).toBe(400);
    const ok = await api('post', '/teacher/quizzes', guru, quizBody([q1], { classId: c.insertId }));
    expect(ok.status).toBe(201);
    created.quiz.push(ok.body.id);
  });
});

describe('ubah/hapus soal yang sudah dikerjakan (REQ-4.8.5)', () => {
  it('PUT membuat soal baru, lama di-soft-delete, kuis dialihkan, riwayat lama utuh', async () => {
    const q = await mkQ(num({ prompt: 'Soal lama uji bank?', answerKey: '10' }));
    const qz = (await api('post', '/teacher/quizzes', guru, quizBody([q]))).body.id;
    created.quiz.push(qz);
    const att = await api('post', `/quizzes/${qz}/attempts`, siswa);
    expect(att.status).toBe(201);
    await api('put', `/attempts/${att.body.id}/answers`, siswa, { answers: { [q]: '10' } });
    const sub = await api('post', `/attempts/${att.body.id}/submit`, siswa);
    expect(sub.body.score).toBe(100);

    expect((await api('get', '/teacher/questions', guru)).body.find((x) => x.id === q).usedInAttempts).toBe(true);
    const put = await api('put', `/teacher/questions/${q}`, guru, num({ prompt: 'Soal baru uji bank?', answerKey: '20' }));
    expect(put.status).toBe(200);
    expect(put.body.replaced).toBe(q);
    expect(put.body.id).not.toBe(q);
    created.q.push(put.body.id);

    expect((await query('SELECT deleted_at FROM questions WHERE id=?', [q]))[0].deleted_at).not.toBeNull();
    const list = (await api('get', '/teacher/questions', guru)).body;
    expect(list.find((x) => x.id === q)).toBeUndefined();
    expect(list.find((x) => x.id === put.body.id).answerKey).toBe('20');
    expect((await api('get', '/teacher/quizzes', guru)).body.find((x) => x.id === qz).questionIds).toEqual([put.body.id]);

    const old = (await api('get', `/attempts/${att.body.id}`, siswa)).body;
    expect(old.score).toBe(100);
    expect(old.results[0].prompt).toBe('Soal lama uji bank?');
    expect(old.results[0].correctAnswer).toBe('10');
    expect(old.results[0].isCorrect).toBe(true);
  });
  it('PUT soal belum dikerjakan: ubah di tempat', async () => {
    const q = await mkQ(num());
    const r = await api('put', `/teacher/questions/${q}`, guru, num({ prompt: 'Hitung nilai x lagi?' }));
    expect(r.body).toEqual({ id: q });
    expect((await api('put', '/teacher/questions/999999', guru, num())).status).toBe(404);
  });
  it('DELETE soft delete, lepas dari kuis, tercatat di log; kuis yang sudah dikerjakan 409', async () => {
    const q = await mkQ(num());
    const qz = (await api('post', '/teacher/quizzes', guru, quizBody([q]))).body.id;
    expect((await api('delete', `/teacher/questions/${q}`, guru)).status).toBe(200);
    expect((await query('SELECT deleted_at FROM questions WHERE id=?', [q]))[0].deleted_at).not.toBeNull();
    expect(await query('SELECT 1 FROM quiz_questions WHERE question_id=?', [q])).toHaveLength(0);
    expect((await query("SELECT 1 FROM activity_logs WHERE action='content_delete' AND target=?", [`question:${q}`])).length).toBe(1);
    expect((await api('delete', `/teacher/questions/${q}`, guru)).status).toBe(404);

    const q2 = await mkQ(num());
    const qz2 = (await api('post', '/teacher/quizzes', guru, quizBody([q2]))).body.id;
    created.quiz.push(qz2);
    await api('post', `/quizzes/${qz2}/attempts`, siswa);
    const d = await api('delete', `/teacher/quizzes/${qz2}`, guru);
    expect(d.status).toBe(409);
    expect(d.body.error).toBe('Kuis sudah dikerjakan siswa, tidak bisa dihapus.');
    expect((await api('delete', `/teacher/quizzes/${qz}`, guru)).status).toBe(200);
  });
});

describe('R16: kuis kelas hanya untuk anggota', () => {
  it('siswa non-anggota tidak melihat dan tidak bisa memulai; anggota bisa', async () => {
    const q = await mkQ(num());
    const c = await query("INSERT INTO classes (name, code, teacher_id) VALUES ('Kelas Uji Bank 2', 'UJB002', ?)", [guruId]);
    created.cls.push(c.insertId);
    const qz = (await api('post', '/teacher/quizzes', guru, quizBody([q], { classId: c.insertId }))).body.id;
    created.quiz.push(qz);
    expect((await api('get', '/quizzes', siswa)).body.some((x) => x.id === qz)).toBe(false);
    expect((await api('post', `/quizzes/${qz}/attempts`, siswa)).status).toBe(404);
    await query('INSERT INTO class_members (class_id, user_id) VALUES (?, ?)', [c.insertId, siswaId]);
    expect((await api('get', '/quizzes', siswa)).body.some((x) => x.id === qz)).toBe(true);
    expect((await api('post', `/quizzes/${qz}/attempts`, siswa)).status).toBe(201);
  });
});
