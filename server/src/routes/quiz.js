import { Router } from 'express';
import db, { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { gradeAnswer, scoreAttempt } from '../quiz/grade.js';

const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const GRACE_SEC = 5;
export const expiredSql = (t) => `${t}.deadline_at < NOW() - INTERVAL ${GRACE_SEC} SECOND`;
const NO_ACCESS = 'Anda tidak punya akses ke percobaan ini.';
const siswaOnly = [requireAuth, requireRole('siswa')];

const shuffled = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

// Menilai attempt secara atomik: submitted_at, score, dan is_correct dalam satu transaksi.
export async function grade(attemptId) {
  const conn = await db.pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[a]] = await conn.query('SELECT submitted_at FROM attempts WHERE id=? FOR UPDATE', [attemptId]);
    if (!a.submitted_at) {
      const [rows] = await conn.query('SELECT question_id, question_snapshot, answer FROM attempt_answers WHERE attempt_id=?', [attemptId]);
      const flags = rows.map((r) => gradeAnswer(JSON.parse(r.question_snapshot), r.answer));
      for (const [i, r] of rows.entries()) await conn.query('UPDATE attempt_answers SET is_correct=? WHERE attempt_id=? AND question_id=?', [flags[i] ? 1 : 0, attemptId, r.question_id]);
      await conn.query('UPDATE attempts SET submitted_at=NOW(), score=? WHERE id=?', [scoreAttempt(flags), attemptId]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

const loadAttempt = async (id) =>
  (await query(`SELECT a.*, q.title, q.pass_score, NOW() AS now_db, (${expiredSql('a')}) AS expired
                FROM attempts a JOIN quizzes q ON q.id=a.quiz_id WHERE a.id=?`, [id]))[0];

// Mengembalikan true bila attempt baru saja dinilai karena waktu habis.
async function finalizeIfExpired(a) {
  if (a.submitted_at || !a.expired) return false;
  await grade(a.id);
  return true;
}

async function ownAttempt(req) {
  const a = await loadAttempt(Number(req.params.id) || 0);
  if (!a) throw new HttpError(404, 'Percobaan tidak ditemukan.');
  if (a.user_id !== req.user.id || req.user.role !== 'siswa') throw new HttpError(403, NO_ACCESS);
  return a;
}

async function view(a) {
  if (!a.submitted_at) a = await loadAttempt(a.id); // segarkan bila baru dinilai
  const order = JSON.parse(a.question_order);
  const rows = await query('SELECT question_id, question_snapshot, answer, is_correct FROM attempt_answers WHERE attempt_id=?', [a.id]);
  const byId = new Map(rows.map((r) => [r.question_id, { snap: JSON.parse(r.question_snapshot), answer: r.answer, isCorrect: gradeAnswer(JSON.parse(r.question_snapshot), r.answer) }]));
  const items = order.map((o) => {
    const { snap, answer, isCorrect } = byId.get(o.questionId);
    const opts = snap.options && o.options ? o.options.map((id) => snap.options.find((x) => x.id === id)) : snap.options ?? [];
    return { id: o.questionId, snap, answer, isCorrect, options: opts.map(({ id, text }) => ({ id, text })) };
  });
  const base = {
    id: a.id, quizId: a.quiz_id, title: a.title, deadlineAt: a.deadline_at, serverNow: a.now_db,
    submittedAt: a.submitted_at ?? null,
    questions: items.map((i) => ({ id: i.id, type: i.snap.type, prompt: i.snap.prompt, options: i.options })),
    answers: Object.fromEntries(items.filter((i) => i.answer != null).map((i) => [i.id, i.answer])),
  };
  if (!a.submitted_at) return base;
  const score = Number(a.score);
  return {
    ...base, score, passScore: a.pass_score, passed: score >= a.pass_score,
    results: items.map((i) => ({
      questionId: i.id, prompt: i.snap.prompt, type: i.snap.type, options: i.options, answer: i.answer,
      correctAnswer: i.snap.answer_key, isCorrect: i.isCorrect, explanation: i.snap.explanation,
    })),
  };
}

router.get('/quizzes', ...siswaOnly, wrap(async (req, res) => {
  const topic = typeof req.query.topic === 'string' ? req.query.topic : null;
  const expired = await query(`SELECT id FROM attempts WHERE user_id=? AND submitted_at IS NULL AND ${expiredSql('attempts')}`, [req.user.id]);
  for (const e of expired) await grade(e.id);
  const rows = await query(
    `SELECT q.id, q.title, t.slug AS topic, q.time_limit_sec, q.max_attempts, q.pass_score,
       (SELECT COUNT(*) FROM quiz_questions qq JOIN questions s ON s.id=qq.question_id AND s.deleted_at IS NULL WHERE qq.quiz_id=q.id) AS question_count,
       (SELECT COUNT(*) FROM attempts a WHERE a.quiz_id=q.id AND a.user_id=?) AS used,
       (SELECT MAX(a.score) FROM attempts a WHERE a.quiz_id=q.id AND a.user_id=? AND a.submitted_at IS NOT NULL) AS best,
       (SELECT MAX(a.id) FROM attempts a WHERE a.quiz_id=q.id AND a.user_id=? AND a.submitted_at IS NULL) AS open_id
     FROM quizzes q JOIN topics t ON t.id=q.topic_id WHERE (? IS NULL OR t.slug=?) AND (q.class_id IS NULL OR q.class_id IN (SELECT class_id FROM class_members WHERE user_id=?)) ORDER BY q.id`,
    [req.user.id, req.user.id, req.user.id, topic, topic, req.user.id]);
  res.json(rows.map((r) => ({
    id: r.id, title: r.title, topic: r.topic, questionCount: Number(r.question_count), timeLimitSec: r.time_limit_sec,
    maxAttempts: r.max_attempts, passScore: r.pass_score, attemptsUsed: Number(r.used),
    attemptsLeft: Math.max(0, r.max_attempts - Number(r.used)), bestScore: r.best == null ? null : Number(r.best), openAttemptId: r.open_id,
  })));
}));

router.post('/quizzes/:id/attempts', ...siswaOnly, wrap(async (req, res) => {
  const conn = await db.pool.getConnection();
  let attemptId, created = false;
  try {
    await conn.beginTransaction();
    await conn.query('SELECT id FROM users WHERE id=? FOR UPDATE', [req.user.id]); // serialisasi klik ganda per siswa
    const [[quiz]] = await conn.query('SELECT * FROM quizzes WHERE id=?', [Number(req.params.id) || 0]);
    if (!quiz) throw new HttpError(404, 'Kuis tidak ditemukan.');
    if (quiz.class_id) {
      const [[m]] = await conn.query('SELECT 1 AS ok FROM class_members WHERE class_id=? AND user_id=?', [quiz.class_id, req.user.id]);
      if (!m) throw new HttpError(404, 'Kuis tidak ditemukan.');
    }
    const [[open]] = await conn.query(
      `SELECT id FROM attempts WHERE quiz_id=? AND user_id=? AND submitted_at IS NULL AND deadline_at > NOW() LIMIT 1`, [quiz.id, req.user.id]);
    if (open) attemptId = open.id;
    else {
      const [[{ used }]] = await conn.query('SELECT COUNT(*) AS used FROM attempts WHERE quiz_id=? AND user_id=?', [quiz.id, req.user.id]);
      if (used >= quiz.max_attempts) throw new HttpError(409, 'Kesempatan mengerjakan kuis ini sudah habis.');
      const [qs] = await conn.query(
        `SELECT q.* FROM quiz_questions qq JOIN questions q ON q.id=qq.question_id AND q.deleted_at IS NULL WHERE qq.quiz_id=? ORDER BY qq.sort, q.id`, [quiz.id]);
      const snaps = qs.map((q) => ({ id: q.id, type: q.type, prompt: q.prompt, options: q.options ? JSON.parse(q.options) : null, answer_key: q.answer_key, tolerance_pct: Number(q.tolerance_pct), explanation: q.explanation }));
      const order = (quiz.shuffle ? shuffled(snaps) : snaps).map((s) => ({
        questionId: s.id, options: s.options ? (quiz.shuffle ? shuffled(s.options) : s.options).map((o) => o.id) : null,
      }));
      const [r] = await conn.query(
        'INSERT INTO attempts (quiz_id, user_id, started_at, deadline_at, question_order) VALUES (?, ?, NOW(), NOW() + INTERVAL ? SECOND, ?)',
        [quiz.id, req.user.id, quiz.time_limit_sec, JSON.stringify(order)]);
      attemptId = r.insertId;
      for (const s of snaps) await conn.query('INSERT INTO attempt_answers (attempt_id, question_id, question_snapshot) VALUES (?, ?, ?)', [attemptId, s.id, JSON.stringify(s)]);
      created = true;
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  res.status(created ? 201 : 200).json(await view(await loadAttempt(attemptId)));
}));

router.get('/attempts/:id', requireAuth, wrap(async (req, res) => {
  const a = await ownAttempt(req);
  await finalizeIfExpired(a);
  res.json(await view(a));
}));

router.put('/attempts/:id/answers', requireAuth, wrap(async (req, res) => {
  const a = await ownAttempt(req);
  if (await finalizeIfExpired(a) || a.submitted_at) throw new HttpError(409, a.submitted_at && !a.expired ? 'Percobaan ini sudah dikumpulkan.' : 'Waktu habis. Jawaban sudah dinilai otomatis.');
  const answers = req.body?.answers;
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw new HttpError(400, 'Format jawaban tidak valid.');
  const entries = Object.entries(answers);
  if (entries.some(([, v]) => typeof v !== 'string' || v.length > 100)) throw new HttpError(400, 'Jawaban harus berupa teks maksimal 100 karakter.');
  // Penulisan dijaga di SQL: jawaban tidak berubah bila attempt dinilai di antara pemeriksaan dan penulisan.
  for (const [qid, v] of entries)
    await query(`UPDATE attempt_answers aa JOIN attempts t ON t.id=aa.attempt_id SET aa.answer=?
      WHERE aa.attempt_id=? AND aa.question_id=? AND t.submitted_at IS NULL AND t.deadline_at >= NOW() - INTERVAL ${GRACE_SEC} SECOND`, [v, a.id, Number(qid) || 0]);
  if ((await loadAttempt(a.id)).submitted_at) throw new HttpError(409, 'Waktu habis. Jawaban sudah dinilai otomatis.');
  res.json({ ok: true, savedAt: new Date().toISOString() });
}));

router.post('/attempts/:id/submit', requireAuth, wrap(async (req, res) => {
  const a = await ownAttempt(req);
  if (!a.submitted_at) await grade(a.id);
  res.json(await view(a));
}));

export default router;
