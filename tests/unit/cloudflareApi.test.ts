import { afterEach, describe, expect, it } from 'vitest';
import { createGenerateThumbnailHandler } from '../../netlify/functions/generate-thumbnail.js';
import {
  generateThumbnailWithCloudflare,
  parseImageMetadata,
} from '../../netlify/functions/_shared/providers/cloudflare.js';
import { createSampleProject } from '../../src/lib/sample/sampleProject';

// Minimal valid 1x1 PNG binary
const VALID_PNG_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x05, 0x00, // width 1280
  0x00, 0x00, 0x02, 0xd0, // height 720
  0x08, 0x02, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00,
]);

const VALID_PNG_BASE64 = Buffer.from(VALID_PNG_BYTES).toString('base64');

function makePayload() {
  const sample = createSampleProject();
  const concept = sample.releasePackage!.thumbnailConcepts[0]!;
  return {
    projectId: 'proj_1',
    projectType: 'music_video' as const,
    conceptId: concept.id,
    brief: sample.brief,
    concept,
    settings: { aspectRatio: '16:9' as const },
  };
}

function makeRequest(body: unknown, method = 'POST') {
  return new Request('http://localhost:8888/api/generate-thumbnail', {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('Phase 6: Cloudflare Workers AI Thumbnail Generation API', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('rejects missing concept, invalid concept structure, and unsupported methods', async () => {
    const handler = createGenerateThumbnailHandler({
      generateThumbnail: async () => ({
        buffer: VALID_PNG_BYTES,
        mimeType: 'image/png',
        width: 1280,
        height: 720,
      }),
    });

    const getRes = await handler(
      new Request('http://localhost:8888/api/generate-thumbnail', { method: 'GET' })
    );
    expect(getRes.status).toBe(405);

    const missingConceptRes = await handler(
      makeRequest({
        projectId: 'proj_1',
        projectType: 'music_video',
        conceptId: 'concept_1',
        brief: makePayload().brief,
      })
    );
    expect(missingConceptRes.status).toBe(400);

    const invalidConceptRes = await handler(
      makeRequest({
        ...makePayload(),
        concept: { name: 'Incomplete' },
      })
    );
    expect(invalidConceptRes.status).toBe(400);
  });

  it('decodes base64 Cloudflare output, validates image metadata, and returns binary image headers', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'cf-account-test';
    process.env.CLOUDFLARE_API_TOKEN = 'cf-secret-token';
    process.env.CLOUDFLARE_IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';

    const result = await generateThumbnailWithCloudflare(makePayload(), {
      fetchFn: async (_url: string, init: RequestInit) => {
        const sent = JSON.parse(String(init.body));
        expect(sent.prompt).toContain('Strictly NO text');
        expect(sent.width).toBeUndefined();
        expect(sent.height).toBeUndefined();
        return new Response(
          JSON.stringify({
            success: true,
            result: { image: VALID_PNG_BASE64 },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      },
    });

    expect(result.mimeType).toBe('image/png');
    expect(result.width).toBe(1280);
    expect(result.height).toBe(720);

    const handler = createGenerateThumbnailHandler({
      generateThumbnail: async () => result,
    });
    const res = await handler(makeRequest(makePayload()));

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/png');
    expect(res.headers.get('X-Request-Id')).toMatch(/^req_/);
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(bytes.byteLength).toBe(VALID_PNG_BYTES.byteLength);
  });

  it('handles missing credentials, rate limits, quotas, timeouts, invalid bytes, and oversized images', async () => {
    delete process.env.CLOUDFLARE_ACCOUNT_ID;
    delete process.env.CLOUDFLARE_API_TOKEN;
    await expect(generateThumbnailWithCloudflare(makePayload())).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      status: 503,
    });

    process.env.CLOUDFLARE_ACCOUNT_ID = 'cf-account-test';
    process.env.CLOUDFLARE_API_TOKEN = 'cf-secret-token';

    await expect(
      generateThumbnailWithCloudflare(makePayload(), {
        fetchFn: async () => new Response('Rate limited', { status: 429 }),
      })
    ).rejects.toMatchObject({ code: 'PROVIDER_RATE_LIMITED', status: 429 });

    await expect(
      generateThumbnailWithCloudflare(makePayload(), {
        fetchFn: async () => new Response('Quota exceeded', { status: 402 }),
      })
    ).rejects.toMatchObject({ code: 'PROVIDER_QUOTA_EXCEEDED', status: 429 });

    await expect(
      generateThumbnailWithCloudflare(makePayload(), {
        fetchFn: async () => {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          throw err;
        },
      })
    ).rejects.toMatchObject({ code: 'GENERATION_TIMEOUT', status: 504 });

    await expect(
      generateThumbnailWithCloudflare(makePayload(), {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              success: true,
              result: { image: Buffer.from('<svg><script>alert(1)</script></svg>').toString('base64') },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          ),
      })
    ).rejects.toMatchObject({ code: 'INVALID_AI_RESPONSE', status: 502 });

    // Oversized image > 4MB
    const oversized = new Uint8Array(4 * 1024 * 1024 + 32);
    oversized.set(VALID_PNG_BYTES, 0);
    await expect(
      generateThumbnailWithCloudflare(makePayload(), {
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              success: true,
              result: { image: Buffer.from(oversized).toString('base64') },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          ),
      })
    ).rejects.toMatchObject({ code: 'IMAGE_TOO_LARGE', status: 413 });
  });

  it('rejects non-image headers in parseImageMetadata', () => {
    expect(parseImageMetadata(new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).toBeNull();
    expect(parseImageMetadata(VALID_PNG_BYTES)).toEqual({
      mimeType: 'image/png',
      width: 1280,
      height: 720,
    });
  });
});
