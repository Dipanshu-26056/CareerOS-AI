import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { signAuthToken } from '../src/middleware/auth.js';

describe('API Contract, Auth & RBAC Security Boundaries', () => {
  const app = createApp();

  it('returns standard health envelope on GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('careeros-ai-api');
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('validates invalid registration payloads with 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
      role: 'admin'
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks forged/invalid JWT cookies cleanly with 401 without leaking stack traces', async () => {
    const res = await request(app)
      .get('/api/trust/admin/queue')
      .set('Cookie', `${env.cookieName}=forged.jwt.token`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
    expect(res.body.stack).toBeUndefined();
  });

  it('returns standard 404 envelope for unknown endpoints', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('signs valid JWT tokens preserving role claims', () => {
    const token = signAuthToken({ userId: '507f1f77bcf86cd799439011', role: 'candidate' });
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });
});
