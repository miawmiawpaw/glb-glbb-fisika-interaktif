import request from 'supertest';
import jwt from 'jsonwebtoken';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

let guru, siswa, guruId;
const uploaded = [];
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const mk = (id, role) => jwt.sign({ sub: id, role, name: 'x' }, process.env.JWT_SECRET, { expiresIn: '1h' });
const dir = fileURLToPath(new URL('../uploads/', import.meta.url));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const body = (o = {}) => ({ topicId: 1, title: 'Materi Uji CMS', sections: [{ heading: 'Bagian 1', body: 'Isi <b>teks</b>', media: [] }], ...o });
const upload = (name, buf, type) => request(app).post('/api/teacher/uploads').set(auth(guru)).attach('file', buf, { filename: name, contentType: type });

beforeAll(async () => {
  await migrate(process.env.DB_NAME);
  const u = await query('SELECT id, email FROM users');
  guruId = u.find((x) => x.email === 'guru@glb.test').id;
  guru = mk(guruId, 'guru');
  siswa = mk(u.find((x) => x.email === 'siswa@glb.test').id, 'siswa');
});
afterAll(async () => {
  for (const f of uploaded) fs.rmSync(dir + f, { force: true });
  await query("DELETE FROM materials WHERE title LIKE 'Materi Uji CMS%'");
});

describe('otorisasi', () => {
  it('siswa 403, tamu 401', async () => {
    expect((await request(app).get('/api/teacher/materials').set(auth(siswa))).status).toBe(403);
    expect((await request(app).post('/api/teacher/uploads').set(auth(siswa))).status).toBe(403);
    expect((await request(app).get('/api/teacher/materials')).status).toBe(401);
  });
});

describe('upload', () => {
  it('.exe ditolak 400', async () => {
    const r = await upload('a.exe', Buffer.from('MZ'), 'application/octet-stream');
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Jenis berkas tidak didukung. Gunakan JPG, PNG, MP3, MP4, atau VTT.');
  });
  it('ekstensi png tapi mimetype salah ditolak', async () => {
    expect((await upload('a.png', PNG, 'text/html')).status).toBe(400);
  });
  it('51 MB ditolak 400', async () => {
    const r = await upload('big.mp4', Buffer.alloc(51 * 1024 * 1024), 'video/mp4');
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('Ukuran berkas maksimal 50 MB.');
  }, 30000);
  it('PNG -> 201 dan berkas ada', async () => {
    const r = await upload('x.png', PNG, 'image/png');
    expect(r.status).toBe(201);
    expect(r.body.type).toBe('image');
    expect(r.body.url).toMatch(/^\/uploads\/[0-9a-f]+\.png$/);
    const f = r.body.url.replace('/uploads/', '');
    uploaded.push(f);
    expect(fs.existsSync(dir + f)).toBe(true);
    expect((await request(app).get(r.body.url)).status).toBe(200);
  });
});

describe('materi', () => {
  it('validasi: gambar tanpa alt, url asing, judul pendek', async () => {
    const img = (m) => body({ sections: [{ heading: 'H', body: '', media: [m] }] });
    const a = await request(app).post('/api/teacher/materials').set(auth(guru)).send(img({ type: 'image', url: '/uploads/a.png', alt: ' ' }));
    expect(a.status).toBe(400);
    expect(a.body.fields).toBeTruthy();
    expect(JSON.stringify(a.body.fields)).toContain('Teks alternatif gambar wajib diisi.');
    expect((await request(app).post('/api/teacher/materials').set(auth(guru)).send(img({ type: 'audio', url: 'http://x/a.mp3' }))).status).toBe(400);
    expect((await request(app).post('/api/teacher/materials').set(auth(guru)).send(body({ title: 'ab' }))).status).toBe(400);
    expect((await request(app).post('/api/teacher/materials').set(auth(guru)).send(body({ topicId: 999 }))).status).toBe(400);
  });
  it('draft -> tak terlihat publik -> publish -> terlihat -> unpublish', async () => {
    const c = await request(app).post('/api/teacher/materials').set(auth(guru)).send(body());
    expect(c.status).toBe(201);
    expect(c.body.status).toBe('draft');
    const id = c.body.id;
    expect((await request(app).get(`/api/materials/${id}`)).status).toBe(404);
    const prev = await request(app).get(`/api/teacher/materials/${id}`).set(auth(guru));
    expect(prev.body).toMatchObject({ id, status: 'draft', topicSlug: 'glb' });
    expect((await request(app).post(`/api/teacher/materials/${id}/publish`).set(auth(guru))).status).toBe(200);
    expect((await request(app).get(`/api/materials/${id}`)).status).toBe(200);
    const put = await request(app).put(`/api/teacher/materials/${id}`).set(auth(guru)).send({ title: 'Materi Uji CMS 2' });
    expect(put.body).toMatchObject({ title: 'Materi Uji CMS 2', status: 'published' });
    await request(app).post(`/api/teacher/materials/${id}/unpublish`).set(auth(guru));
    expect((await request(app).get(`/api/materials/${id}`)).status).toBe(404);
    const list = await request(app).get('/api/teacher/materials').set(auth(guru));
    expect(list.body.find((m) => m.id === id)).toMatchObject({ status: 'draft', topicSlug: 'glb' });
  });
  it('hapus menulis activity_logs content_delete', async () => {
    const c = await request(app).post('/api/teacher/materials').set(auth(guru)).send(body());
    const id = c.body.id;
    await query('INSERT INTO progress (user_id, material_id) VALUES (?, ?)', [guruId, id]);
    expect((await request(app).delete(`/api/teacher/materials/${id}`).set(auth(guru))).status).toBe(204);
    expect((await request(app).get(`/api/teacher/materials/${id}`).set(auth(guru))).status).toBe(404);
    const logs = await query("SELECT * FROM activity_logs WHERE action='content_delete' AND target LIKE ?", [`material:${id} %`]);
    expect(logs).toHaveLength(1);
  });
});
