import request from 'supertest';
import { afterEach, describe, it, expect } from 'vitest';
import app from '../src/app.js';

const origCors = process.env.CORS_ORIGIN;
afterEach(() => {
  if (origCors === undefined) delete process.env.CORS_ORIGIN;
  else process.env.CORS_ORIGIN = origCors;
});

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
  it('CORS mengizinkan origin terdaftar dan preflight OPTIONS -> 204', async () => {
    process.env.CORS_ORIGIN = 'https://labgerak.netlify.app/, https://preview.netlify.app';
    const pre = await request(app).options('/api/auth/login').set('Origin', 'https://labgerak.netlify.app');
    expect(pre.status).toBe(204);
    expect(pre.headers['access-control-allow-origin']).toBe('https://labgerak.netlify.app');
    expect(pre.headers['cross-origin-resource-policy']).toBe('cross-origin');

    const bad = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(bad.status).toBe(200);
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });
});
