import request from 'supertest';
import { describe, it, expect, beforeAll } from 'vitest';

const { default: app } = await import('../src/app.js');
const { migrate } = await import('../src/migrate.js');
const { query } = await import('../src/db.js');

beforeAll(() => migrate(process.env.DB_NAME));

describe('topik', () => {
  it('daftar 3 topik terurut dengan materialCount', async () => {
    const r = await request(app).get('/api/topics');
    expect(r.status).toBe(200);
    expect(r.body.map((t) => t.slug)).toEqual(['glb', 'glbb', 'parabola']);
    expect(r.body[0]).toMatchObject({ materialCount: 1 });
  });
  it('detail topik memuat materi terbit; slug asing 404', async () => {
    const r = await request(app).get('/api/topics/glb');
    expect(r.body.topic.slug).toBe('glb');
    expect(r.body.materials[0]).toEqual({ id: 1, title: 'Materi GLB' });
    const bad = await request(app).get('/api/topics/xx');
    expect(bad.status).toBe(404);
    expect(bad.body.error).toBe('Topik tidak ditemukan.');
  });
});

describe('materi', () => {
  it('materi terbit: sections ter-parse, memuat media', async () => {
    const r = await request(app).get('/api/materials/1');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ id: 1, topicSlug: 'glb' });
    expect(r.body.sections.some((s) => s.media.some((m) => m.type === 'video' && m.captions_url))).toBe(true);
    expect(r.body.sections.every((s) => s.media.filter((m) => m.type === 'image').every((m) => m.alt))).toBe(true);
  });
  it('REQ-4.2.3: tiap materi (GLB, GLBB, parabola) punya gambar, audio, dan video bertakarir, dan berkasnya ada', async () => {
    const { existsSync } = await import('node:fs');
    for (const id of [1, 2, 3]) {
      const media = (await request(app).get(`/api/materials/${id}`)).body.sections.flatMap((x) => x.media);
      for (const t of ['image', 'audio', 'video']) expect(media.some((m) => m.type === t), `materi ${id} ${t}`).toBe(true);
      for (const m of media) {
        for (const u of [m.url, m.captions_url].filter(Boolean)) expect(existsSync(new URL(`..${u}`, import.meta.url)), u).toBe(true);
      }
    }
  });
  it('draft & tak ada -> 404 untuk publik', async () => {
    await query("UPDATE materials SET status='draft' WHERE id=3");
    const r = await request(app).get('/api/materials/3');
    await query("UPDATE materials SET status='published' WHERE id=3");
    expect(r.status).toBe(404);
    expect(r.body.error).toBe('Materi tidak ditemukan.');
    expect((await request(app).get('/api/materials/999')).status).toBe(404);
    expect((await request(app).get('/api/materials/abc')).status).toBe(404);
  });
});

describe('contoh', () => {
  it('daftar per topik berisi simType & simParams objek', async () => {
    const r = await request(app).get('/api/examples?topic=glb');
    expect(r.body).toHaveLength(2);
    expect(r.body[0]).toMatchObject({ topicSlug: 'glb', simType: 'glb', simParams: { x0: 0, v: 0.5, t: 24 } });
    expect(Array.isArray(r.body[0].solution)).toBe(true);
    expect(r.body[0].known.v).toBe('0,5 m/s');
  });
  it('tanpa filter semua; detail & 404', async () => {
    expect((await request(app).get('/api/examples')).body).toHaveLength(6);
    const one = await request(app).get('/api/examples/1');
    expect(one.body.id).toBe(1);
    expect((await request(app).get('/api/examples/999')).status).toBe(404);
  });
});
