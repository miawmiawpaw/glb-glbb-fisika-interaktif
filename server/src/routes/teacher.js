import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { query } from '../db.js';
import { logActivity } from '../log.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';

const router = Router();
router.use('/teacher', requireAuth, requireRole('guru', 'admin'));
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

// ---- upload ----
const UPLOAD_DIR = fileURLToPath(new URL('../../uploads/', import.meta.url));
export const UPLOAD_TYPES = { '.jpg': ['image/jpeg', 'image'], '.jpeg': ['image/jpeg', 'image'], '.png': ['image/png', 'image'],
  '.mp3': ['audio/mpeg', 'audio'], '.mp4': ['video/mp4', 'video'], '.vtt': ['text/vtt', 'captions'] };
const uploadCfg = {
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_r, f, cb) => {
    const t = UPLOAD_TYPES[path.extname(f.originalname).toLowerCase()];
    cb(t && t[0] === f.mimetype ? null : new HttpError(400, 'Jenis berkas tidak didukung. Gunakan JPG, PNG, MP3, MP4, atau VTT.'), !!t && t[0] === f.mimetype);
  },
};
const diskUpload = multer({
  ...uploadCfg,
  storage: multer.diskStorage({
    destination: (_r, _f, cb) => { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); cb(null, UPLOAD_DIR); },
    filename: (_r, f, cb) => cb(null, crypto.randomBytes(16).toString('hex') + path.extname(f.originalname).toLowerCase()),
  }),
}).single('file');
const memUpload = multer({ ...uploadCfg, storage: multer.memoryStorage() }).single('file');

router.post('/teacher/uploads', (req, res, next) => {
  const blobs = Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
  (blobs ? memUpload : diskUpload)(req, res, async (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(new HttpError(400, 'Ukuran berkas maksimal 50 MB.'));
    if (err) return next(err);
    if (!req.file) return next(new HttpError(400, 'Pilih berkas yang akan diunggah.'));
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (!blobs) return res.status(201).json({ url: `/uploads/${req.file.filename}`, type: UPLOAD_TYPES[ext][1] });
    try {
      const { getStore } = await import('@netlify/blobs');
      const filename = crypto.randomBytes(16).toString('hex') + ext;
      await getStore('uploads').set(filename, req.file.buffer, { metadata: { contentType: req.file.mimetype } });
      res.status(201).json({ url: `/uploads/${filename}`, type: UPLOAD_TYPES[ext][1] });
    } catch (e) {
      next(e);
    }
  });
});

// ---- validasi ----
const isUp = (u) => typeof u === 'string' && u.startsWith('/uploads/') && !u.includes('..');
function validate(b, partial) {
  const f = {};
  const has = (k) => !partial || b[k] !== undefined;
  if (has('title') && !(typeof b.title === 'string' && b.title.trim().length >= 3 && b.title.trim().length <= 160))
    f.title = 'Judul harus 3-160 karakter.'; // kolom materials.title = VARCHAR(160)
  if (has('sections')) {
    const s = b.sections;
    if (!Array.isArray(s) || s.length < 1 || s.length > 30) f.sections = 'Materi harus memiliki 1-30 bagian.';
    else s.forEach((x, i) => {
      const e = [];
      if (typeof x?.heading !== 'string' || !x.heading.trim() || x.heading.length > 200) e.push('Judul bagian wajib diisi (maks. 200 karakter).');
      if (x?.body != null && (typeof x.body !== 'string' || x.body.length > 20000)) e.push('Isi bagian maksimal 20.000 karakter.');
      if (x?.media != null && !Array.isArray(x.media)) e.push('Media harus berupa daftar.');
      else (x?.media ?? []).forEach((m, j) => {
        if (!['image', 'audio', 'video'].includes(m?.type)) e.push(`Media ${j + 1}: jenis harus image, audio, atau video.`);
        else if (!isUp(m.url)) e.push(`Media ${j + 1}: unggah berkas terlebih dahulu.`);
        else if (m.alt != null && (typeof m.alt !== 'string' || m.alt.length > 500)) e.push(`Media ${j + 1}: teks alternatif maksimal 500 karakter.`);
        else if (m.type === 'image' && !(typeof m.alt === 'string' && m.alt.trim())) e.push('Teks alternatif gambar wajib diisi.');
        if (m?.captions_url != null && m.captions_url !== '' && (m.type !== 'video' || !isUp(m.captions_url))) e.push(`Media ${j + 1}: berkas teks (VTT) tidak valid.`);
      });
      if (e.length) (f.sections ??= {})[i] = e.join(' ');
    });
  }
  return f;
}
const clean = (sections) => sections.map((s) => ({
  heading: s.heading.trim(), body: s.body ?? '',
  media: (s.media ?? []).map((m) => ({ type: m.type, url: m.url, alt: m.alt?.trim() ?? '', captions_url: m.captions_url || null })),
}));
async function checkTopic(id) {
  const [t] = Number.isSafeInteger(id) ? await query('SELECT id FROM topics WHERE id=?', [id]) : [];
  if (!t) throw new HttpError(400, 'Data materi belum valid.', { topicId: 'Pilih topik yang valid.' });
}
const bad = (f) => { if (Object.keys(f).length) throw new HttpError(400, 'Data materi belum valid.', f); };

// ---- materi ----
const SEL = `SELECT m.id, m.topic_id, t.slug, m.title, m.sections, m.status, m.updated_at
  FROM materials m JOIN topics t ON t.id=m.topic_id`;
const full = (m) => ({ id: m.id, topicId: m.topic_id, topicSlug: m.slug, title: m.title, status: m.status,
  updatedAt: m.updated_at, sections: JSON.parse(m.sections) });
const load = async (id) => {
  const [m] = await query(`${SEL} WHERE m.id=?`, [id]);
  if (!m) throw new HttpError(404, 'Materi tidak ditemukan.');
  return m;
};

router.get('/teacher/materials', wrap(async (_req, res) => {
  const rows = await query(`${SEL} ORDER BY m.id`);
  res.json(rows.map(({ sections: _s, ...m }) => ({ id: m.id, topicId: m.topic_id, topicSlug: m.slug, title: m.title, status: m.status, updatedAt: m.updated_at })));
}));

router.get('/teacher/materials/:id', wrap(async (req, res) => res.json(full(await load(req.params.id)))));

router.post('/teacher/materials', wrap(async (req, res) => {
  bad(validate(req.body, false));
  await checkTopic(req.body.topicId);
  const r = await query("INSERT INTO materials (topic_id, title, sections, status, updated_by) VALUES (?,?,?,'draft',?)",
    [req.body.topicId, req.body.title.trim(), JSON.stringify(clean(req.body.sections)), req.user.id]);
  res.status(201).json(full(await load(r.insertId)));
}));

// Mengedit materi terbit tetap terbit (model sederhana, tanpa versi draf terpisah).
router.put('/teacher/materials/:id', wrap(async (req, res) => {
  const cur = await load(req.params.id);
  const b = req.body;
  bad(validate(b, true));
  if (b.topicId !== undefined) await checkTopic(b.topicId);
  await query('UPDATE materials SET topic_id=?, title=?, sections=?, updated_by=? WHERE id=?',
    [b.topicId ?? cur.topic_id, b.title?.trim() ?? cur.title, b.sections ? JSON.stringify(clean(b.sections)) : cur.sections, req.user.id, cur.id]);
  res.json(full(await load(cur.id)));
}));

for (const [act, status] of [['publish', 'published'], ['unpublish', 'draft']])
  router.post(`/teacher/materials/:id/${act}`, wrap(async (req, res) => {
    const m = await load(req.params.id);
    await query('UPDATE materials SET status=?, updated_by=? WHERE id=?', [status, req.user.id, m.id]);
    res.json(full(await load(m.id)));
  }));

router.delete('/teacher/materials/:id', wrap(async (req, res) => {
  const m = await load(req.params.id);
  await query('DELETE FROM materials WHERE id=?', [m.id]); // progress ikut terhapus (ON DELETE CASCADE)
  await logActivity(req.user.id, 'content_delete', `material:${m.id} ${m.title}`);
  res.status(204).end();
}));

export default router;
