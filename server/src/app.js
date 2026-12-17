import './env.js';
import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import quizRoutes from './routes/quiz.js';
import contentRoutes from './routes/content.js';
import teacherRoutes from './routes/teacher.js';
import questionRoutes from './routes/questions.js';
import classRoutes from './routes/classes.js';
import adminRoutes from './routes/admin.js';
import progressRoutes from './routes/progress.js';
import { errorHandler, notFound } from './middleware/errors.js';

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(fileURLToPath(new URL('../uploads/', import.meta.url))));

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
