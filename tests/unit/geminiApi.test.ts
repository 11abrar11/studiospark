import { afterEach, describe, expect, it } from 'vitest';
import { createGeneratePackageHandler } from '../../netlify/functions/generate-package.js';
import { createRegenerateSectionHandler } from '../../netlify/functions/regenerate-section.js';
import {
  generateReleasePackageWithGemini,
  regenerateSectionWithGemini,
} from '../../netlify/functions/_shared/providers/gemini.js';

const VALID_BRIEF = {
  projectName: 'After the Rain',
  projectType: 'song',
  genre: 'Indie Pop',
  story: 'Finding quiet hope after a difficult chapter.',
  mood: ['Reflective', 'Warm'],
  language: 'English',
  creatorName: 'Aarav',
};

const VALID_GEMINI_JSON = {
  titles: [
    'Aarav — After the Rain (Official Audio)',
    'After the Rain | Indie Pop Single by Aarav',
    'Finding Light After the Storm — After the Rain',
    'After the Rain (Lyric & Atmosphere Visual) — Aarav',
    'Aarav: After the Rain [New Indie Pop Release]',
  ],
  description:
    'Written during a quiet autumn morning, "After the Rain" traces the slow return of warmth after uncertainty.',
  hashtags: [
    '#AfterTheRain',
    '#Aarav',
    '#IndiePop',
    '#NewMusic',
    '#IndieSongwriter',
    '#AcousticIndie',
    '#ReflectiveMusic',
    '#MusicRelease',
    '#HeadphoneMusic',
    '#ChillIndie',
  ],
  keywords: [
    'After the Rain Aarav',
    'Aarav indie pop song',
    'emotional indie pop release',
    'hopeful acoustic indie track',
    'quiet autumn indie music',
    'new indie pop single',
    'warm reflective indie song',
    'independent musician release',
    'melodic indie pop listening',
    'calm evening music track',
    'sincere indie songwriting',
    'after the storm song',
    'indie singer songwriter 2026',
    'atmospheric pop release',
    'late night chill indie',
  ],
  thumbnailConcepts: [
    {
      name: 'Golden Window Drops',
      visualDirection: 'Raindrops clinging to a warm sunlit window overlooking soft trees.',
      subject: 'Rain-beaded glass pane catching early morning sunlight',
      environment: 'Quiet room window facing misty greenery',
      lighting: 'Warm golden hour morning sunbeams through cool mist',
      colorPalette: ['#182026', '#E5B46B', '#6A837B'],
      composition: 'Foreground droplets sharp on right, clean dark shadow left for title.',
      emotionalTone: 'Hopeful and tranquil',
      textOverlaySuggestion: 'AFTER THE RAIN',
      textPlacement: 'Left-aligned in muted dark shadow area',
      imagePrompt:
        'Macro view of glowing morning raindrops on dark window glass with soft golden sunlight and misty trees beyond, shallow depth of field, clean dark space on left.',
    },
    {
      name: 'Wet Pavement Sunbeam',
      visualDirection: 'Reflections of warm sky breaking through wet asphalt after a downpour.',
      subject: 'Empty quiet street puddle reflecting amber clouds',
      environment: 'Suburban tree-lined street right after rainfall',
      lighting: 'Low warm post-rain sun breaking over cool blue pavement',
      colorPalette: ['#101820', '#D9A75E', '#4F6978'],
      composition: 'Low ground-level angle with reflective puddle on right and dark tarmac left.',
      emotionalTone: 'Reflective and open',
      textOverlaySuggestion: 'CLEAR SKIES',
      textPlacement: 'Upper-left dark overcast sky',
      imagePrompt:
        'Low angle cinematic photograph of a wet asphalt road reflecting warm golden clouds breaking through storm mist, serene atmosphere, clean negative space left.',
    },
    {
      name: 'Porch Guitar Dusk',
      visualDirection: 'Silhouetted acoustic guitar resting beside an open porch door as clouds clear.',
      subject: 'Acoustic guitar leaning against a weathered wooden doorway',
      environment: 'Dim porch looking out toward soft evening light',
      lighting: 'Warm interior lamp spill balanced against cool twilight blue',
      colorPalette: ['#141418', '#C88E56', '#3B4D61'],
      composition: 'Guitar framed on right third with deep shadowy wall on left.',
      emotionalTone: 'Intimate and sincere',
      textOverlaySuggestion: 'AARAV • SINGLE',
      textPlacement: 'Middle-left shadow wall',
      imagePrompt:
        'Atmospheric photograph of an acoustic guitar resting by an open porch doorway after rain at twilight, warm amber glow inside, cool blue mist outside, dark left wall.',
    },
  ],
  pinnedComment:
    'Thank you for listening to After the Rain. Where were you the first time you heard this track?',
};

function makeJsonRequest(url: string, body: unknown, method = 'POST', extraHeaders: Record<string, string> = {}) {
  return new Request(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
      ...extraHeaders,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('Phase 4: Gemini Text Generation & Section Regeneration API', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('validates requests and rejects malformed, oversized, invalid project type, or unsupported methods', async () => {
    const handler = createGeneratePackageHandler({
      generateReleasePackage: async () => VALID_GEMINI_JSON,
    });

    // Unsupported method
    const getRes = await handler(
      new Request('http://localhost:8888/api/generate-package', { method: 'GET' })
    );
    expect(getRes.status).toBe(405);

    // Malformed JSON
    const badJsonRes = await handler(
      makeJsonRequest('http://localhost:8888/api/generate-package', '{bad json')
    );
    expect(badJsonRes.status).toBe(400);
    expect((await badJsonRes.json()).error.code).toBe('INVALID_REQUEST');

    // Empty body
    const emptyRes = await handler(
      makeJsonRequest('http://localhost:8888/api/generate-package', '')
    );
    expect(emptyRes.status).toBe(400);

    // Invalid project type
    const badTypeRes = await handler(
      makeJsonRequest('http://localhost:8888/api/generate-package', {
        projectId: 'p1',
        brief: { projectName: 'Test', projectType: 'podcast' },
      })
    );
    expect(badTypeRes.status).toBe(400);
    expect((await badTypeRes.json()).error.code).toBe('INVALID_PROJECT_TYPE');

    // Oversized body (>32KB)
    const hugeRes = await handler(
      makeJsonRequest('http://localhost:8888/api/generate-package', {
        projectId: 'p1',
        brief: { ...VALID_BRIEF, story: 'x'.repeat(35000) },
      })
    );
    expect(hugeRes.status).toBe(413);
  });

  it('generates and validates structured release package from Gemini provider', async () => {
    process.env.GEMINI_API_KEY = 'test-secret-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const pkg = await generateReleasePackageWithGemini(VALID_BRIEF, {
      clientFactory: () => ({
        models: {
          generateContent: async () => ({
            text: JSON.stringify(VALID_GEMINI_JSON),
          }),
        },
      }),
    });

    const handler = createGeneratePackageHandler({
      generateReleasePackage: async () => pkg,
    });

    const res = await handler(
      makeJsonRequest('http://localhost:8888/api/generate-package', {
        projectId: 'proj_1',
        brief: VALID_BRIEF,
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.titles).toHaveLength(5);
    expect(json.data.hashtags).toHaveLength(10);
    expect(json.data.keywords).toHaveLength(15);
    expect(json.data.thumbnailConcepts).toHaveLength(3);
    expect(JSON.stringify(json)).not.toContain('test-secret-key');
  });

  it('handles missing credentials, rate limits, quotas, and invalid AI output safely', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(generateReleasePackageWithGemini(VALID_BRIEF)).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      status: 503,
    });

    process.env.GEMINI_API_KEY = 'test-secret-key';

    // Rate limit
    await expect(
      generateReleasePackageWithGemini(VALID_BRIEF, {
        clientFactory: () => ({
          models: {
            generateContent: async () => {
              const err = new Error('Too many requests - rate limit');
              (err as { status?: number }).status = 429;
              throw err;
            },
          },
        }),
      })
    ).rejects.toMatchObject({ code: 'PROVIDER_RATE_LIMITED', status: 429 });

    // Quota exceeded
    await expect(
      generateReleasePackageWithGemini(VALID_BRIEF, {
        clientFactory: () => ({
          models: {
            generateContent: async () => {
              throw new Error('RESOURCE_EXHAUSTED: quota exceeded');
            },
          },
        }),
      })
    ).rejects.toMatchObject({ code: 'PROVIDER_QUOTA_EXCEEDED', status: 429 });

    // Invalid AI output (only 2 titles instead of 5)
    await expect(
      generateReleasePackageWithGemini(VALID_BRIEF, {
        clientFactory: () => ({
          models: {
            generateContent: async () => ({
              text: JSON.stringify({ ...VALID_GEMINI_JSON, titles: ['One', 'Two'] }),
            }),
          },
        }),
      })
    ).rejects.toMatchObject({ code: 'INVALID_AI_RESPONSE', status: 502 });
  });

  it('regenerates individual sections independently and rejects invalid sections', async () => {
    process.env.GEMINI_API_KEY = 'test-secret-key';

    const regenTitles = await regenerateSectionWithGemini(
      {
        section: 'titles',
        brief: VALID_BRIEF,
        instructions: 'Make them punchier',
      },
      {
        clientFactory: () => ({
          models: {
            generateContent: async () => ({
              text: JSON.stringify({
                titles: ['Title 1', 'Title 2', 'Title 3', 'Title 4', 'Title 5'],
              }),
            }),
          },
        }),
      }
    );

    expect(regenTitles).toHaveLength(5);
    expect(regenTitles[0]).toEqual({ id: 'title_1', text: 'Title 1' });

    const handler = createRegenerateSectionHandler({
      regenerateSection: async () => regenTitles,
    });

    const okRes = await handler(
      makeJsonRequest('http://localhost:8888/api/regenerate-section', {
        projectId: 'proj_1',
        section: 'titles',
        brief: VALID_BRIEF,
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.section).toBe('titles');
    expect(okJson.data).toHaveLength(5);

    const invalidSectionRes = await handler(
      makeJsonRequest('http://localhost:8888/api/regenerate-section', {
        projectId: 'proj_1',
        section: 'unknownSection',
        brief: VALID_BRIEF,
      })
    );
    expect(invalidSectionRes.status).toBe(400);
    expect((await invalidSectionRes.json()).error.code).toBe('INVALID_SECTION');
  });

  it('enforces Turnstile verification when TURNSTILE_SECRET_KEY is configured', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    const handler = createGeneratePackageHandler({
      generateReleasePackage: async () => VALID_GEMINI_JSON,
      turnstileFetch: async () =>
        new Response(JSON.stringify({ success: true }), { status: 200 }),
    });

    const missingTokenRes = await handler(
      makeJsonRequest('http://localhost:8888/api/generate-package', {
        projectId: 'proj_1',
        brief: VALID_BRIEF,
      })
    );
    expect(missingTokenRes.status).toBe(403);
    expect((await missingTokenRes.json()).error.code).toBe('BOT_VERIFICATION_FAILED');

    const withTokenRes = await handler(
      makeJsonRequest('http://localhost:8888/api/generate-package', {
        projectId: 'proj_1',
        brief: VALID_BRIEF,
        turnstileToken: 'valid-token',
      })
    );
    expect(withTokenRes.status).toBe(200);
  });
});
