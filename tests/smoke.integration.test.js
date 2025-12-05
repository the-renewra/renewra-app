// Smoke & integration tests for backend-frontend linkage (Jest + supertest)
const request = require('supertest');
const app = require('../server');

describe('API Health & Linkage', () => {
  it('should return 200 and status ok for /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// Add more tests for auth, routine, leaderboard, etc. as described in tests.md
