import { GoogleGenAI, Type } from '@google/genai';
import { AppError, ERROR_CODES } from '../errors.js';
import {
  TEXT_SYSTEM_PROMPT,
  REGENERATE_SECTION_SYSTEM_PROMPT,
  buildGeneratePackageUserPrompt,
  buildRegenerateSectionUserPrompt,
} from '../prompts.js';
import {
  normalizeReleasePackage,
  rawThumbnailConceptSchema,
} from '../schemas.js';
import { z } from 'zod';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_TIMEOUT_MS = 28000;

const THUMBNAIL_CONCEPT_GEMINI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    visualDirection: { type: Type.STRING },
    subject: { type: Type.STRING },
    environment: { type: Type.STRING },
    lighting: { type: Type.STRING },
    colorPalette: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    composition: { type: Type.STRING },
    emotionalTone: { type: Type.STRING },
    textOverlaySuggestion: { type: Type.STRING },
    textPlacement: { type: Type.STRING },
    imagePrompt: { type: Type.STRING },
  },
  required: [
    'name',
    'visualDirection',
    'subject',
    'environment',
    'lighting',
    'colorPalette',
    'composition',
    'emotionalTone',
    'textOverlaySuggestion',
    'textPlacement',
    'imagePrompt',
  ],
};

const FULL_PACKAGE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    titles: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    description: { type: Type.STRING },
    hashtags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    keywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    thumbnailConcepts: {
      type: Type.ARRAY,
      items: THUMBNAIL_CONCEPT_GEMINI_SCHEMA,
    },
    pinnedComment: { type: Type.STRING },
  },
  required: [
    'titles',
    'description',
    'hashtags',
    'keywords',
    'thumbnailConcepts',
    'pinnedComment',
  ],
};

function getSectionResponseSchema(section) {
  switch (section) {
    case 'titles':
      return {
        type: Type.OBJECT,
        properties: {
          titles: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['titles'],
      };
    case 'description':
      return {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
        },
        required: ['description'],
      };
    case 'hashtags':
      return {
        type: Type.OBJECT,
        properties: {
          hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['hashtags'],
      };
    case 'keywords':
      return {
        type: Type.OBJECT,
        properties: {
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['keywords'],
      };
    case 'thumbnailConcepts':
      return {
        type: Type.OBJECT,
        properties: {
          thumbnailConcepts: {
            type: Type.ARRAY,
            items: THUMBNAIL_CONCEPT_GEMINI_SCHEMA,
          },
        },
        required: ['thumbnailConcepts'],
      };
    case 'pinnedComment':
      return {
        type: Type.OBJECT,
        properties: {
          pinnedComment: { type: Type.STRING },
        },
        required: ['pinnedComment'],
      };
    default:
      throw new AppError({
        code: ERROR_CODES.INVALID_SECTION,
        message: 'Unsupported section requested.',
        status: 400,
        retryable: false,
      });
  }
}

export function stripMarkdownCodeFences(rawText) {
  const trimmed = String(rawText || '').trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();

  if (!apiKey || apiKey === 'replace_with_your_gemini_api_key') {
    throw new AppError({
      code: ERROR_CODES.PROVIDER_UNAVAILABLE,
      message: 'The text generation service is not configured on this server.',
      status: 503,
      retryable: false,
    });
  }

  return { apiKey, model };
}

function mapGeminiError(err) {
  if (err instanceof AppError) return err;

  const status = typeof err?.status === 'number' ? err.status : Number(err?.code || 0);
  const msg = String(err?.message || '').toLowerCase();

  if (err?.name === 'AbortError' || msg.includes('timeout') || msg.includes('timed out')) {
    return new AppError({
      code: ERROR_CODES.GENERATION_TIMEOUT,
      message: 'The text generation service took too long to respond. Please try again.',
      status: 504,
      retryable: true,
    });
  }

  if (status === 429 || msg.includes('rate limit') || msg.includes('too many requests')) {
    return new AppError({
      code: ERROR_CODES.PROVIDER_RATE_LIMITED,
      message: 'The text generation service is receiving high demand. Please retry shortly.',
      status: 429,
      retryable: true,
    });
  }

  if (msg.includes('quota') || msg.includes('billing') || msg.includes('resource_exhausted')) {
    return new AppError({
      code: ERROR_CODES.PROVIDER_QUOTA_EXCEEDED,
      message: 'The text generation quota has been reached. Try sample mode or retry later.',
      status: 429,
      retryable: false,
    });
  }

  return new AppError({
    code: ERROR_CODES.PROVIDER_UNAVAILABLE,
    message: 'The text generation service is temporarily unavailable. Please try again.',
    status: 503,
    retryable: true,
  });
}

async function callGeminiStructured({
  systemInstruction,
  userPrompt,
  responseSchema,
  maxOutputTokens,
  clientFactory,
}) {
  const { apiKey, model } = getGeminiConfig();
  const ai = clientFactory ? clientFactory(apiKey) : new GoogleGenAI({ apiKey });

  const timeoutPromise = new Promise((_, reject) => {
    const timer = setTimeout(() => {
      const err = new Error('Gemini request timed out');
      err.name = 'AbortError';
      reject(err);
    }, GEMINI_TIMEOUT_MS);
    if (typeof timer.unref === 'function') timer.unref();
  });

  let response;
  try {
    response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          temperature: 0.75,
          maxOutputTokens,
        },
      }),
      timeoutPromise,
    ]);
  } catch (err) {
    throw mapGeminiError(err);
  }

  const rawText = response?.text;
  if (!rawText || typeof rawText !== 'string') {
    throw new AppError({
      code: ERROR_CODES.INVALID_AI_RESPONSE,
      message: 'The AI model returned an empty response. Please retry.',
      status: 502,
      retryable: true,
    });
  }

  try {
    return JSON.parse(stripMarkdownCodeFences(rawText));
  } catch {
    throw new AppError({
      code: ERROR_CODES.INVALID_AI_RESPONSE,
      message: 'The AI model returned invalid JSON output. Please retry.',
      status: 502,
      retryable: true,
    });
  }
}

export async function generateReleasePackageWithGemini(brief, options = {}) {
  const parsedJson = await callGeminiStructured({
    systemInstruction: TEXT_SYSTEM_PROMPT,
    userPrompt: buildGeneratePackageUserPrompt(brief),
    responseSchema: FULL_PACKAGE_RESPONSE_SCHEMA,
    maxOutputTokens: 3200,
    clientFactory: options.clientFactory,
  });

  try {
    return normalizeReleasePackage(parsedJson);
  } catch {
    throw new AppError({
      code: ERROR_CODES.INVALID_AI_RESPONSE,
      message: 'Generated output did not match the release package contract. Please retry.',
      status: 502,
      retryable: true,
    });
  }
}

export async function regenerateSectionWithGemini(input, options = {}) {
  const parsedJson = await callGeminiStructured({
    systemInstruction: REGENERATE_SECTION_SYSTEM_PROMPT,
    userPrompt: buildRegenerateSectionUserPrompt(input),
    responseSchema: getSectionResponseSchema(input.section),
    maxOutputTokens: 1800,
    clientFactory: options.clientFactory,
  });

  try {
    switch (input.section) {
      case 'titles': {
        const titles = z.array(z.string().trim().min(1).max(200)).length(5).parse(parsedJson?.titles);
        return titles.map((text, idx) => ({ id: `title_${idx + 1}`, text }));
      }
      case 'description': {
        return z.string().trim().min(1).max(5000).parse(parsedJson?.description);
      }
      case 'hashtags': {
        return z
          .array(
            z
              .string()
              .trim()
              .min(2)
              .max(60)
              .refine((v) => v.startsWith('#'))
          )
          .length(10)
          .parse(parsedJson?.hashtags);
      }
      case 'keywords': {
        return z
          .array(
            z
              .string()
              .trim()
              .min(1)
              .max(80)
              .refine((v) => !v.startsWith('#'))
          )
          .length(15)
          .parse(parsedJson?.keywords);
      }
      case 'thumbnailConcepts': {
        const concepts = z
          .array(rawThumbnailConceptSchema)
          .length(3)
          .parse(parsedJson?.thumbnailConcepts);
        return concepts.map((concept, idx) => ({
          ...concept,
          id: `concept_${idx + 1}`,
        }));
      }
      case 'pinnedComment': {
        return z.string().trim().min(1).max(1500).parse(parsedJson?.pinnedComment);
      }
      default:
        throw new Error('Invalid section');
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError({
      code: ERROR_CODES.INVALID_AI_RESPONSE,
      message: 'Regenerated content did not match the expected section schema. Please retry.',
      status: 502,
      retryable: true,
    });
  }
}
