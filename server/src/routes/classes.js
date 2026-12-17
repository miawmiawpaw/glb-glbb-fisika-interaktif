import { Router } from 'express';
import { randomInt } from 'node:crypto';
import ExcelJS from 'exceljs';
import { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { logActivity } from '../log.js';
import { grade, expiredSql } from './quiz.js';

const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const guruOnly = [requireAuth, requireRole('guru', 'admin')];
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const NAME_ERR = 'Nama kelas harus 2 sampai 100 karakter.';
const validName = (n) => typeof n === 'string' && n.trim().length >= 2 && n.trim().length <= 100;

const NO_ACCESS = 'Kamu tidak punya akses ke kelas ini.';

async function ownedClass(req, denied = NO_ACCESS, ownerOnly = false) {
  const [c] = await query('SELECT * FROM classes WHERE id=?', [Number(req.params.id) || 0]);
  if (!c) throw new HttpError(404, 'Kelas tidak ditemukan.');
  if ((ownerOnly || req.user.role !== 'admin') && c.teacher_id !== req.user.id) throw new HttpError(403, denied);
  return c;
}

router.get('/classes', guruOnly, wrap(async (req, res) => {
  const admin = req.user.role === 'admin';
  const rows = await query(
    `SELECT c.id, c.name, c.code, c.is_active, (SELECT COUNT(*) FROM class_members m WHERE m.class_id=c.id) AS n
     FROM classes c ${admin ? '' : 'WHERE c.teacher_id=?'} ORDER BY c.id`, admin ? [] : [req.user.id]);
  res.json(rows.map((r) => ({ id: r.id, name: r.name, code: r.code, isActive: !!r.is_active, memberCount: Number(r.n) })));
}));

router.post('/classes', guruOnly, wrap(async (req, res) => {
  if (!validName(req.body?.name)) throw new HttpError(400, NAME_ERR, { name: NAME_ERR });
  const name = req.body.name.trim();
  for (let i = 0; i < 10; i++) {
    const code = newCode();
    try {
      const r = await query('INSERT INTO classes (name, code, teacher_id) VALUES (?,?,?)', [name, code, req.user.id]);
      return res.status(201).json({ id: r.insertId, name, code, isActive: true, memberCount: 0 });
    } catch (e) {
      if (e.code !== 'ER_DUP_ENTRY') throw e;
    }
  }
  throw new HttpError(500, 'Gagal membuat kode kelas. Coba lagi.');
}));

router.patch('/classes/:id', guruOnly, wrap(async (req, res) => {
  const c = await ownedClass(req);
  const { name, isActive } = req.body ?? {};
  if (name !== undefined && !validName(name)) throw new HttpError(400, NAME_ERR, { name: NAME_ERR });
  if (isActive !== undefined && typeof isActive !== 'boolean') throw new HttpError(400, 'isActive harus true/false.');
  await query('UPDATE classes SET name=?, is_active=? WHERE id=?', [name === undefined ? c.name : name.trim(), isActive === undefined ? c.is_active : isActive ? 1 : 0, c.id]);
  res.json({ ok: true });
}));

router.delete('/classes/:id', guruOnly, wrap(async (req, res) => {
  const c = await ownedClass(req);
  // quizzes.class_id ON DELETE SET NULL would make the class's private quizzes public.
  const r = await query('DELETE FROM classes WHERE id=? AND NOT EXISTS (SELECT 1 FROM quizzes WHERE class_id=?)', [c.id, c.id]);
  if (!r.affectedRows) throw new HttpError(409, 'Kelas ini masih punya kuis. Hapus atau pindahkan kuisnya dulu.');
  await logActivity(req.user.id, 'content_delete', `class:${c.id}`);
  res.status(204).end();
}));

router.post('/classes/join', requireAuth, requireRole('siswa'), wrap(async (req, res) => {
  const code = String(req.body?.code ?? '').trim().toUpperCase();
  const [c] = await query('SELECT id, name FROM classes WHERE code=? AND is_active=1', [code]);
  if (!c) throw new HttpError(404, 'Kode kelas tidak ditemukan atau tidak aktif.');
  await query('INSERT IGNORE INTO class_members (class_id, user_id) VALUES (?,?)', [c.id, req.user.id]);
  res.json({ classId: c.id, name: c.name });
}));

router.get('/me/classes', requireAuth, requireRole('siswa'), wrap(async (req, res) => {
  const rows = await query(
    `SELECT c.id, c.name, u.name AS teacherName FROM class_members m JOIN classes c ON c.id=m.class_id JOIN users u ON u.id=c.teacher_id
     WHERE m.user_id=? ORDER BY m.joined_at`, [req.user.id]);
  res.json(rows);
}));

async function buildRecap(c) {
  const expired = await query(
    `SELECT a.id FROM attempts a JOIN class_members m ON m.user_id=a.user_id AND m.class_id=? JOIN quizzes q ON q.id=a.quiz_id
     WHERE (q.class_id=? OR q.class_id IS NULL) AND a.submitted_at IS NULL AND ${expiredSql('a')}`, [c.id, c.id]);
  for (const e of expired) await grade(e.id);
  const quizzes = await query(
    `SELECT q.id, q.title, q.pass_score, t.slug AS topicSlug FROM quizzes q JOIN topics t ON t.id=q.topic_id
     WHERE q.class_id=? OR q.class_id IS NULL ORDER BY q.id`, [c.id]);
  const students = await query(
    `SELECT u.id, u.name, u.email FROM class_members m JOIN users u ON u.id=m.user_id WHERE m.class_id=? ORDER BY m.joined_at, u.id`, [c.id]);
  const best = await query(
    `SELECT a.user_id, a.quiz_id, MAX(a.score) AS best FROM attempts a JOIN class_members m ON m.user_id=a.user_id AND m.class_id=?
     WHERE a.submitted_at IS NOT NULL GROUP BY a.user_id, a.quiz_id`, [c.id]);
  const wrong = await query(
    `SELECT a.quiz_id, aa.question_id, MAX(aa.question_snapshot) AS snap, SUM(aa.is_correct=0) AS wrongCount, COUNT(*) AS attemptCount
     FROM attempt_answers aa JOIN attempts a ON a.id=aa.attempt_id JOIN class_members m ON m.user_id=a.user_id AND m.class_id=?
     WHERE a.submitted_at IS NOT NULL GROUP BY a.quiz_id, aa.question_id HAVING wrongCount > 0
     ORDER BY a.quiz_id, wrongCount DESC, aa.question_id`, [c.id]);
  const [{ total }] = await query("SELECT COUNT(*) AS total FROM materials WHERE status='published'");
  const done = await query(
    `SELECT p.user_id, COUNT(*) AS n FROM progress p JOIN materials mt ON mt.id=p.material_id AND mt.status='published'
     JOIN class_members m ON m.user_id=p.user_id AND m.class_id=? WHERE p.completed_at IS NOT NULL GROUP BY p.user_id`, [c.id]);
  const doneBy = new Map(done.map((d) => [d.user_id, Number(d.n)]));

  const score = new Map(best.map((b) => [`${b.user_id}:${b.quiz_id}`, Number(b.best)]));
  const summary = {}, mostMissed = {};
  for (const q of quizzes) {
    const v = students.map((s) => score.get(`${s.id}:${q.id}`)).filter((x) => x !== undefined);
    const r1 = (x) => Math.round(x * 10) / 10;
    summary[q.id] = v.length
      ? { avg: r1(v.reduce((a, b) => a + b, 0) / v.length), max: Math.max(...v), min: Math.min(...v), passPct: r1((100 * v.filter((x) => x >= q.pass_score).length) / v.length), attemptedCount: v.length }
      : { avg: null, max: null, min: null, passPct: null, attemptedCount: 0 };
    mostMissed[q.id] = wrong.filter((w) => w.quiz_id === q.id).slice(0, 3)
      .map((w) => ({ questionId: w.question_id, prompt: JSON.parse(w.snap).prompt, wrongCount: Number(w.wrongCount), attemptCount: Number(w.attemptCount) }));
  }
  return {
    class: { id: c.id, name: c.name, code: c.code },
    quizzes: quizzes.map(({ id, title, topicSlug }) => ({ id, title, topicSlug })),
    students: students.map((s) => ({
      ...s, scores: Object.fromEntries(quizzes.map((q) => [q.id, score.get(`${s.id}:${q.id}`) ?? null])),
      materialsCompleted: doneBy.get(s.id) ?? 0, materialsTotal: Number(total),
    })),
    summary, mostMissed,
  };
}

const RECAP_DENIED = 'Hanya guru pemilik kelas yang dapat melihat rekap ini.';

router.get('/classes/:id/recap', guruOnly, wrap(async (req, res) => res.json(await buildRecap(await ownedClass(req, RECAP_DENIED, true)))));

router.get('/classes/:id/recap.xlsx', guruOnly, wrap(async (req, res) => {
  const c = await ownedClass(req, RECAP_DENIED, true);
  const r = await buildRecap(c);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Rekap');
  ws.addRow(['No', 'Nama', 'Email', ...r.quizzes.map((q) => q.title), 'Materi selesai']);
  r.students.forEach((s, i) => ws.addRow([i + 1, s.name, s.email, ...r.quizzes.map((q) => s.scores[q.id]), `${s.materialsCompleted}/${s.materialsTotal}`]));
  ws.getRow(1).font = { bold: true };
  const sm = wb.addWorksheet('Ringkasan');
  sm.addRow(['Kuis', 'Rata-rata', 'Tertinggi', 'Terendah', '% Tuntas', 'Soal paling sering salah']);
  for (const q of r.quizzes) {
    const s = r.summary[q.id];
    sm.addRow([q.title, s.avg, s.max, s.min, s.passPct, r.mostMissed[q.id].map((m) => `${m.prompt} (${m.wrongCount}x salah)`).join('; ')]);
  }
  sm.getRow(1).font = { bold: true };
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="rekap-${c.code}.xlsx"`);
  res.send(Buffer.from(await wb.xlsx.writeBuffer()));
}));

export default router;
