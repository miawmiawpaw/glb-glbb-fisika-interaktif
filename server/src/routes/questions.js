import { Router } from 'express';
import { parseDecimal } from '../../../shared/physics/src/index.js';
import db, { query } from '../db.js';
import { logActivity } from '../log.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';

const router = Router();
router.use('/teacher', requireAuth, requireRole('guru', 'admin'));
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const fail = (fields) => new HttpError(400, 'Data tidak valid. Periksa kolom yang ditandai.', fields);
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const int = (v, lo, hi, def) => (v === undefined || v === null || v === '' ? def : Number.isInteger(Number(v)) && Number(v) >= lo && Number(v) <= hi ? Number(v) : NaN);

const isAdmin = (req) => req.user.role === 'admin';
function assertOwner(req, row, what) {
  if (!isAdmin(req) && row.created_by !== req.user.id) throw new HttpError(403, `${what} ini bukan buatanmu, jadi kamu tidak bisa mengubah atau menghapusnya.`);
}

const qOut = (r) => ({
  id: r.id, topicId: r.topic_id, topicSlug: r.slug, type: r.type, prompt: r.prompt,
  options: r.options ? JSON.parse(r.options) : null, answerKey: r.answer_key,
  tolerancePct: Number(r.tolerance_pct), explanation: r.explanation, usedInAttempts: !!r.used,
});

async function validQuestion(b) {
  const f = {};
  const prompt = str(b.prompt);
  if (prompt.length < 5 || prompt.length > 2000) f.prompt = 'Teks soal harus 5-2000 karakter.';
  if (!str(b.explanation)) f.explanation = 'Pembahasan wajib diisi.';
  else if (str(b.explanation).length > 5000) f.explanation = 'Pembahasan maksimal 5.000 karakter.';
  const key = typeof b.answerKey === 'number' ? String(b.answerKey) : str(b.answerKey);
  if (!key) f.answerKey = 'Kunci jawaban wajib diisi.';
  if (!['mc', 'numeric'].includes(b.type)) f.type = 'Jenis soal harus pilihan ganda atau isian numerik.';
  const tol = b.tolerancePct === undefined || b.tolerancePct === '' ? 1 : Number(b.tolerancePct);
  if (!(tol >= 0 && tol <= 50)) f.tolerancePct = 'Toleransi harus antara 0 dan 50 persen.';
  const [t] = await query('SELECT id FROM topics WHERE id=?', [Number(b.topicId) || 0]);
  if (!t) f.topicId = 'Pilih topik yang valid.';
  let options = null, answerKey = key;
  if (b.type === 'mc') {
    const o = b.options;
    if (!Array.isArray(o) || o.length < 2 || o.length > 6) f.options = 'Pilihan jawaban harus 2-6 item.';
    else {
      options = o.map((x, i) => ({ id: str(x?.id) || String.fromCharCode(97 + i), text: str(x?.text) }));
      if (options.some((x) => !x.text)) f.options = 'Teks pilihan tidak boleh kosong.';
      else if (options.some((x) => x.text.length > 1000 || x.id.length > 100)) f.options = 'Teks pilihan maksimal 1.000 karakter (id maksimal 100).';
      else if (new Set(options.map((x) => x.id)).size !== options.length) f.options = 'Id pilihan harus unik.';
      else if (key && !options.some((x) => x.id === key)) f.answerKey = 'Kunci jawaban harus salah satu pilihan.';
    }
  } else if (b.type === 'numeric' && key) {
    const n = parseDecimal(key);
    if (!Number.isFinite(n)) f.answerKey = 'Kunci jawaban harus berupa angka (boleh memakai koma).';
    else answerKey = String(key).trim().replace(',', '.');
  }
  if (Object.keys(f).length) throw fail(f);
  return { topicId: Number(b.topicId), type: b.type, prompt, options: options && JSON.stringify(options), answerKey, tol, explanation: str(b.explanation) };
}

const Q_SQL = `SELECT q.*, t.slug, EXISTS(SELECT 1 FROM attempt_answers aa WHERE aa.question_id=q.id) AS used
               FROM questions q JOIN topics t ON t.id=q.topic_id WHERE q.deleted_at IS NULL`;
const INS = 'INSERT INTO questions (topic_id, type, prompt, options, answer_key, tolerance_pct, explanation, created_by) VALUES (?,?,?,?,?,?,?,?)';
const insArgs = (v, uid) => [v.topicId, v.type, v.prompt, v.options, v.answerKey, v.tol, v.explanation, uid];

router.get('/teacher/questions', wrap(async (req, res) => {
  const topic = typeof req.query.topic === 'string' ? req.query.topic : null;
  res.json((await query(`${Q_SQL} AND (? OR q.created_by=?) AND (? IS NULL OR t.slug=?) ORDER BY q.id`, [isAdmin(req), req.user.id, topic, topic])).map(qOut));
}));

router.post('/teacher/questions', wrap(async (req, res) => {
  const v = await validQuestion(req.body ?? {});
  const r = await query(INS, insArgs(v, req.user.id));
  res.status(201).json({ id: r.insertId });
}));

router.put('/teacher/questions/:id', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const [old] = await query(`${Q_SQL} AND q.id=?`, [id]);
  if (!old) throw new HttpError(404, 'Soal tidak ditemukan.');
  assertOwner(req, old, 'Soal');
  const v = await validQuestion(req.body ?? {});
  if (!old.used) {
    await query('UPDATE questions SET topic_id=?, type=?, prompt=?, options=?, answer_key=?, tolerance_pct=?, explanation=? WHERE id=?',
      [v.topicId, v.type, v.prompt, v.options, v.answerKey, v.tol, v.explanation, id]);
    return res.json({ id });
  }
  // REQ-4.8.5: soal yang pernah dikerjakan tidak diubah; buat versi baru dan arsipkan yang lama.
  const conn = await db.pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(INS, insArgs(v, old.created_by)); // versi baru tetap milik pembuatnya, juga saat admin yang mengedit
    await conn.query('UPDATE questions SET deleted_at=NOW() WHERE id=?', [id]);
    await conn.query('UPDATE quiz_questions SET question_id=? WHERE question_id=?', [r.insertId, id]);
    await conn.commit();
    res.json({ id: r.insertId, replaced: id });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

router.delete('/teacher/questions/:id', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const [old] = await query('SELECT created_by FROM questions WHERE id=? AND deleted_at IS NULL', [id]);
  if (!old) throw new HttpError(404, 'Soal tidak ditemukan.');
  assertOwner(req, old, 'Soal');
  const r = await query('UPDATE questions SET deleted_at=NOW() WHERE id=? AND deleted_at IS NULL', [id]);
  if (!r.affectedRows) throw new HttpError(404, 'Soal tidak ditemukan.');
  await query('DELETE FROM quiz_questions WHERE question_id=?', [id]);
  await logActivity(req.user.id, 'content_delete', `question:${id}`);
  res.json({ ok: true });
}));

// ---- kuis ----
const quizOut = (r, ids) => ({
  id: r.id, topicId: r.topic_id, topicSlug: r.slug, title: r.title, timeLimitSec: r.time_limit_sec,
  maxAttempts: r.max_attempts, passScore: r.pass_score, shuffle: !!r.shuffle, classId: r.class_id, questionIds: ids,
});

async function validQuiz(b, user, quizId = 0) {
  const f = {};
  const title = str(b.title);
  if (title.length < 3 || title.length > 160) f.title = 'Judul harus 3-160 karakter.';
  const timeLimitSec = int(b.timeLimitSec, 60, 7200);
  if (!(timeLimitSec >= 60)) f.timeLimitSec = 'Batas waktu harus 60-7200 detik.';
  const maxAttempts = int(b.maxAttempts, 1, 10, 3);
  if (Number.isNaN(maxAttempts)) f.maxAttempts = 'Jumlah kesempatan harus 1-10.';
  const passScore = int(b.passScore, 0, 100, 75);
  if (Number.isNaN(passScore)) f.passScore = 'Nilai ketuntasan harus 0-100.';
  const [t] = await query('SELECT id FROM topics WHERE id=?', [Number(b.topicId) || 0]);
  if (!t) f.topicId = 'Pilih topik yang valid.';
  let classId = null;
  if (b.classId !== undefined && b.classId !== null && b.classId !== '') {
    const [c] = await query('SELECT teacher_id FROM classes WHERE id=?', [Number(b.classId) || 0]);
    if (!c || (user.role !== 'admin' && c.teacher_id !== user.id)) f.classId = 'Kelas tidak ditemukan atau bukan milik Anda.';
    else classId = Number(b.classId);
  }
  const qids = Array.isArray(b.questionIds) ? b.questionIds.map(Number) : [];
  if (!qids.length || qids.some((n) => !Number.isInteger(n)) || new Set(qids).size !== qids.length) f.questionIds = 'Pilih minimal 1 soal (tanpa duplikat).';
  else {
    // Soal guru lain hanya boleh ikut kalau memang sudah ada di kuis ini (data lama / ditambahkan admin).
    const ok = await query('SELECT id FROM questions WHERE deleted_at IS NULL AND id IN (?) AND (? OR created_by=? OR id IN (SELECT question_id FROM quiz_questions WHERE quiz_id=?))', [qids, user.role === 'admin', user.id, quizId]);
    if (ok.length !== qids.length) f.questionIds = 'Ada soal yang tidak ditemukan atau sudah dihapus.';
  }
  if (Object.keys(f).length) throw fail(f);
  return { title, timeLimitSec, maxAttempts, passScore, shuffle: b.shuffle ? 1 : 0, classId, topicId: Number(b.topicId), qids };
}

async function saveQuiz(id, v, uid) {
  const conn = await db.pool.getConnection();
  try {
    await conn.beginTransaction();
    const a = [v.topicId, v.title, v.timeLimitSec, v.maxAttempts, v.passScore, v.shuffle, v.classId];
    if (id) await conn.query('UPDATE quizzes SET topic_id=?, title=?, time_limit_sec=?, max_attempts=?, pass_score=?, shuffle=?, class_id=? WHERE id=?', [...a, id]);
    else [{ insertId: id }] = await conn.query('INSERT INTO quizzes (topic_id, title, time_limit_sec, max_attempts, pass_score, shuffle, class_id, created_by) VALUES (?,?,?,?,?,?,?,?)', [...a, uid]);
    await conn.query('DELETE FROM quiz_questions WHERE quiz_id=?', [id]);
    for (const [i, q] of v.qids.entries()) await conn.query('INSERT INTO quiz_questions (quiz_id, question_id, sort) VALUES (?,?,?)', [id, q, i]);
    await conn.commit();
    return id;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

router.get('/teacher/quizzes', wrap(async (req, res) => {
  const qs = await query('SELECT q.*, t.slug FROM quizzes q JOIN topics t ON t.id=q.topic_id WHERE (? OR q.created_by=?) ORDER BY q.id', [isAdmin(req), req.user.id]);
  const links = await query('SELECT quiz_id, question_id FROM quiz_questions ORDER BY quiz_id, sort');
  res.json(qs.map((q) => quizOut(q, links.filter((l) => l.quiz_id === q.id).map((l) => l.question_id))));
}));

router.post('/teacher/quizzes', wrap(async (req, res) => {
  const v = await validQuiz(req.body ?? {}, req.user);
  res.status(201).json({ id: await saveQuiz(null, v, req.user.id) });
}));

router.put('/teacher/quizzes/:id', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const [old] = await query('SELECT created_by FROM quizzes WHERE id=?', [id]);
  if (!old) throw new HttpError(404, 'Kuis tidak ditemukan.');
  assertOwner(req, old, 'Kuis');
  const v = await validQuiz(req.body ?? {}, req.user, id);
  res.json({ id: await saveQuiz(id, v, req.user.id) });
}));

router.delete('/teacher/quizzes/:id', wrap(async (req, res) => {
  const id = Number(req.params.id) || 0;
  const [old] = await query('SELECT created_by FROM quizzes WHERE id=?', [id]);
  if (!old) throw new HttpError(404, 'Kuis tidak ditemukan.');
  assertOwner(req, old, 'Kuis');
  if ((await query('SELECT 1 FROM attempts WHERE quiz_id=? LIMIT 1', [id])).length) throw new HttpError(409, 'Kuis sudah dikerjakan siswa, tidak bisa dihapus.');
  await query('DELETE FROM quizzes WHERE id=?', [id]); // quiz_questions ikut terhapus (CASCADE)
  await logActivity(req.user.id, 'content_delete', `quiz:${id}`);
  res.json({ ok: true });
}));

export default router;
