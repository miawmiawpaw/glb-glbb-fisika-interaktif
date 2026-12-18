import './env.js';
import express from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import quizRoutes from './routes/quiz.js';
import contentRoutes from './routes/content.js';
import teacherRoutes, { UPLOAD_TYPES } from './routes/teacher.js';
import questionRoutes from './routes/questions.js';
import classRoutes from './routes/classes.js';
import adminRoutes from './routes/admin.js';
import progressRoutes from './routes/progress.js';
import { errorHandler, notFound } from './middleware/errors.js';

const origins = () => (process.env.CORS_ORIGIN || process.env.APP_URL || '')
  .split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);

const app = express();
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allow = origins();
  if (origin && (allow.includes('*') || allow.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
  }
  next();
});
app.use(express.json({ limit: '1mb' }));
const uploadsDir = [
  fileURLToPath(new URL('../uploads/', import.meta.url)),
  fileURLToPath(new URL('../../../server/uploads/', import.meta.url)),
  path.resolve(process.cwd(), 'server/uploads'),
].find((d) => fs.existsSync(d)) || fileURLToPath(new URL('../uploads/', import.meta.url));
app.use('/uploads', express.static(uploadsDir));
app.get('/uploads/:name', async (req, res, next) => {
  if (!process.env.NETLIFY && !process.env.NETLIFY_BLOBS_CONTEXT) return next();
  try {
    const { getStore } = await import('@netlify/blobs');
    const entry = await getStore('uploads').getWithMetadata(req.params.name, { type: 'arrayBuffer' });
    if (entry === null) return next();
    const type = entry.metadata?.contentType || UPLOAD_TYPES[path.extname(req.params.name).toLowerCase()]?.[0];
    if (type) res.type(type);
    res.send(Buffer.from(entry.data));
  } catch (e) {
    next(e);
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api', quizRoutes);
app.use('/api', contentRoutes);
app.use('/api', teacherRoutes);
app.use('/api', questionRoutes);
app.use('/api', classRoutes);
app.use('/api', progressRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
