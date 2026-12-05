import { describe, expect, it } from 'vitest';
import healthHandler from '../../netlify/functions/health.js';

describe('GET /api/health', () => {
  it('returns operational status without exposing secrets', async () => {
    const request = new Request('http://localhost:8888/api/health', {
      method: 'GET',
      headers: { Origin: 'http://localhost:5173' },
    });

    const response = await healthHandler(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.status).toBe('operational');
    expect(body.requestId).toMatch(/^req_/);
    expect(JSON.stringify(body)).not.toContain('GEMINI_API_KEY');
    expect(JSON.stringify(body)).not.toContain('CLOUDFLARE');
  });

  it('rejects unsupported HTTP methods with 405', async () => {
    const request = new Request('http://localhost:8888/api/health', {
      method: 'POST',
    });

    const response = await healthHandler(request);
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toContain('GET');

    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('METHOD_NOT_ALLOWED');
  });
});
