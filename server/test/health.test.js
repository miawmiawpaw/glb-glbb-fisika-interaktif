import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect } from 'vitest';
import app from '../src/app.js';

describe('kerangka API', () => {
  it('GET /api/health -> 200 {ok:true}', async () => {
    const r = await request(app).get('/api/health');
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true });
  });
  it('rute tak dikenal -> 404 {error}', async () => {
    const r = await request(app).get('/api/tidak-ada');
    expect(r.status).toBe(404);
    expect(r.body.error).toBeTruthy();
  });
  it('JSON rusak -> 400', async () => {
    const r = await request(app).post('/api/auth/me').set('Content-Type', 'application/json').send('{x');
    expect(r.status).toBe(400);
  });
  it('GET /api/auth/me tanpa token -> 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });
  it('GET /api/auth/me dengan token -> user', async () => {
    const t = jwt.sign({ sub: 7, role: 'siswa', name: 'Tes' }, process.env.JWT_SECRET);
    const r = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${t}`);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ id: 7, role: 'siswa', name: 'Tes' });
  });
});
