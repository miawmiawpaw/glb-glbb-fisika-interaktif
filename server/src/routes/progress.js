import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { grade, expiredSql } from './quiz.js';

const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const siswaOnly = [requireAuth, requireRole('siswa')];

const list = async (userId, materialId = null) => (await query(
  `SELECT p.material_id, m.title, t.slug, p.last_section, p.completed_at
   FROM progress p JOIN materials m ON m.id=p.material_id AND m.status='published' JOIN topics t ON t.id=m.topic_id
   WHERE p.user_id=? AND (? IS NULL OR p.material_id=?) ORDER BY t.sort, m.id`, [userId, materialId, materialId]
)).map((r) => ({ materialId: r.material_id, title: r.title, topicSlug: r.slug, lastSection: r.last_section, completedAt: r.completed_at }));

router.get('/progress', ...siswaOnly, wrap(async (req, res) => {
  res.json(await list(req.user.id));
}));

router.put('/progress', ...siswaOnly, wrap(async (req, res) => {
  const { materialId, lastSection, completed = false } = req.body ?? {};
  if (!Number.isSafeInteger(materialId) || materialId < 1) throw new HttpError(400, 'Materi tidak valid.', { materialId: 'Kirim id materi berupa angka bulat.' });
  if (typeof completed !== 'boolean') throw new HttpError(400, 'Status selesai tidak valid.', { completed: 'Isi dengan true atau false.' });
  const [m] = await query("SELECT sections FROM materials WHERE id=? AND status='published'", [materialId]);
  if (!m) throw new HttpError(404, 'Materi tidak ditemukan.');
  const max = Math.max(JSON.parse(m.sections).length - 1, 0);
  if (!Number.isInteger(lastSection) || lastSection < 0 || lastSection > max) throw new HttpError(400, 'Bagian materi tidak valid.', { lastSection: `Isi dengan angka bulat 0 sampai ${max}.` });
  await query(
    `INSERT INTO progress (user_id, material_id, last_section, completed_at) VALUES (?, ?, ?, IF(?, NOW(), NULL))
     ON DUPLICATE KEY UPDATE last_section=VALUES(last_section), completed_at=COALESCE(completed_at, VALUES(completed_at))`,
    [req.user.id, materialId, lastSection, completed]);
  res.json((await list(req.user.id, materialId))[0]);
}));

router.get('/me/history', ...siswaOnly, wrap(async (req, res) => {
  const expired = await query(`SELECT id FROM attempts WHERE user_id=? AND submitted_at IS NULL AND ${expiredSql('attempts')}`, [req.user.id]);
  for (const e of expired) await grade(e.id);
  const rows = await query(
    `SELECT a.id, a.quiz_id, q.title, t.slug, a.score, q.pass_score, a.started_at, a.submitted_at
     FROM attempts a JOIN quizzes q ON q.id=a.quiz_id JOIN topics t ON t.id=q.topic_id
     WHERE a.user_id=? AND a.submitted_at IS NOT NULL ORDER BY a.submitted_at DESC, a.id DESC`, [req.user.id]);
  res.json(rows.map((r) => ({
    attemptId: r.id, quizId: r.quiz_id, title: r.title, topicSlug: r.slug, score: Number(r.score),
    passScore: r.pass_score, passed: Number(r.score) >= r.pass_score, startedAt: r.started_at, submittedAt: r.submitted_at,
  })));
}));

export default router;
