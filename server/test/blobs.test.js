import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';

const store = new Map();
vi.mock('@netlify/blobs', () => ({
  getStore: () => ({
    set: async (k, v, opts) => store.set(k, { data: Buffer.from(v), metadata: opts?.metadata ?? {} }),
    getWithMetadata: async (k) => store.get(k) ?? null,
  }),
}));

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
let guru;

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
  const [g] = await query("SELECT id FROM users WHERE email='guru@glb.test'");
  guru = jwt.sign({ sub: g.id, role: 'guru', name: 'Guru' }, process.env.JWT_SECRET, { expiresIn: '1h' });
});

afterEach(() => {
  delete process.env.NETLIFY_BLOBS_CONTEXT;
  store.clear();
});

describe('Netlify Blobs uploads', () => {
  it('menyimpan dan menyajikan unggahan lewat Blobs saat NETLIFY_BLOBS_CONTEXT aktif', async () => {
    process.env.NETLIFY_BLOBS_CONTEXT = '1';
    const up = await request(app)
      .post('/api/teacher/uploads')
      .set('Authorization', `Bearer ${guru}`)
      .attach('file', PNG, { filename: 'uji.png', contentType: 'image/png' });
    expect(up.status).toBe(201);
    expect(up.body.url).toMatch(/^\/uploads\/[0-9a-f]+\.png$/);

    const get = await request(app).get(up.body.url);
    expect(get.status).toBe(200);
    expect(get.headers['content-type']).toMatch(/image\/png/);
    expect(Buffer.compare(get.body, PNG)).toBe(0);

    expect((await request(app).get('/uploads/tidak-ada.png')).status).toBe(404);
  });
});
