import { Router } from 'express';
import { query } from '../db.js';
import { HttpError } from '../middleware/errors.js';

const router = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

const toExample = (r) => ({
  id: r.id, topicSlug: r.slug, title: r.title, story: r.story, imageUrl: r.image_url,
  known: JSON.parse(r.known), question: r.question, solution: JSON.parse(r.solution),
  simplification: r.simplification, simType: r.sim_type, simParams: JSON.parse(r.sim_params),
});
const EX_SQL = 'SELECT e.*, t.slug FROM examples e JOIN topics t ON t.id=e.topic_id';

router.get('/topics', wrap(async (_req, res) => {
  const rows = await query(
    `SELECT t.id, t.slug, t.title, t.objectives,
       (SELECT COUNT(*) FROM materials m WHERE m.topic_id=t.id AND m.status='published') AS materialCount
     FROM topics t ORDER BY t.sort, t.id`);
  res.json(rows.map((r) => ({ ...r, materialCount: Number(r.materialCount) })));
}));

router.get('/topics/:slug', wrap(async (req, res) => {
  const [topic] = await query('SELECT id, slug, title, objectives FROM topics WHERE slug=?', [req.params.slug]);
  if (!topic) throw new HttpError(404, 'Topik tidak ditemukan.');
  const materials = await query("SELECT id, title FROM materials WHERE topic_id=? AND status='published' ORDER BY id", [topic.id]);
  res.json({ topic, materials });
}));

router.get('/materials/:id', wrap(async (req, res) => {
  const [m] = await query(
    `SELECT m.id, m.topic_id, t.slug, m.title, m.sections FROM materials m JOIN topics t ON t.id=m.topic_id
     WHERE m.id=? AND m.status='published'`, [req.params.id]);
  if (!m) throw new HttpError(404, 'Materi tidak ditemukan.');
  res.json({ id: m.id, topicId: m.topic_id, topicSlug: m.slug, title: m.title, sections: JSON.parse(m.sections) });
}));

router.get('/examples', wrap(async (req, res) => {
  const slug = typeof req.query.topic === 'string' ? req.query.topic : null;
  const rows = await query(`${EX_SQL}${slug ? ' WHERE t.slug=?' : ''} ORDER BY t.sort, e.id`, slug ? [slug] : []);
  res.json(rows.map(toExample));
}));

router.get('/examples/:id', wrap(async (req, res) => {
  const [row] = await query(`${EX_SQL} WHERE e.id=?`, [req.params.id]);
  if (!row) throw new HttpError(404, 'Contoh tidak ditemukan.');
  res.json(toExample(row));
}));

export default router;
