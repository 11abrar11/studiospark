import { z } from 'zod';
import { AppError, ERROR_CODES } from './errors.js';

export const PROJECT_TYPES = ['song', 'music_video', 'short_film'];

export const REGENERABLE_SECTIONS = [
  'titles',
  'description',
  'hashtags',
  'keywords',
  'thumbnailConcepts',
  'pinnedComment',
];

export const creativeBriefSchema = z
  .object({
    projectName: z.string().trim().min(1).max(120),
    projectType: z.enum(PROJECT_TYPES),
    genre: z.string().trim().max(80).optional(),
    story: z.string().trim().max(1500).optional(),
    mood: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
    targetAudience: z.string().trim().max(240).optional(),
    language: z.string().trim().max(60).optional(),
    creatorName: z.string().trim().max(100).optional(),
    additionalInstructions: z.string().trim().max(600).optional(),
  })
  .strict();

export const generatePackageRequestSchema = z
  .object({
    projectId: z.string().trim().min(1).max(80),
    brief: creativeBriefSchema,
    turnstileToken: z.string().trim().max(2048).optional(),
  })
  .strict();

export const rawThumbnailConceptSchema = z
  .object({
    id: z.string().trim().min(1).max(64).optional(),
    name: z.string().trim().min(1).max(120),
    visualDirection: z.string().trim().min(1).max(600),
    subject: z.string().trim().min(1).max(300),
    environment: z.string().trim().min(1).max(300),
    lighting: z.string().trim().min(1).max(250),
    colorPalette: z.array(z.string().trim().min(1).max(40)).min(2).max(6),
    composition: z.string().trim().min(1).max(350),
    emotionalTone: z.string().trim().min(1).max(150),
    textOverlaySuggestion: z.string().trim().min(1).max(80),
    textPlacement: z.string().trim().min(1).max(250),
    imagePrompt: z.string().trim().min(1).max(1200),
  })
  .strict();

export const rawReleasePackageSchema = z
  .object({
    titles: z.array(z.string().trim().min(1).max(200)).length(5),
    description: z.string().trim().min(1).max(5000),
    hashtags: z
      .array(
        z
          .string()
          .trim()
          .min(2)
          .max(60)
          .refine((val) => val.startsWith('#'), 'Hashtag must begin with #')
      )
      .length(10),
    keywords: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(80)
          .refine((val) => !val.startsWith('#'), 'Keyword must not begin with #')
      )
      .length(15),
    thumbnailConcepts: z.array(rawThumbnailConceptSchema).length(3),
    pinnedComment: z.string().trim().min(1).max(1500),
  })
  .strict();

export const regenerateSectionRequestSchema = z
  .object({
    projectId: z.string().trim().min(1).max(80),
    section: z.enum(REGENERABLE_SECTIONS),
    brief: creativeBriefSchema,
    currentPackage: z
      .object({
        titles: z
          .array(z.object({ id: z.string(), text: z.string() }).strict())
          .max(10)
          .optional(),
        selectedTitleId: z.string().max(64).optional(),
        description: z.string().max(5000).optional(),
        hashtags: z.array(z.string().max(60)).max(20).optional(),
        keywords: z.array(z.string().max(80)).max(30).optional(),
        thumbnailConcepts: z.array(rawThumbnailConceptSchema).max(5).optional(),
        pinnedComment: z.string().max(1500).optional(),
      })
      .strict()
      .optional(),
    currentValue: z.unknown().optional(),
    instructions: z.string().trim().max(600).optional(),
    turnstileToken: z.string().trim().max(2048).optional(),
  })
  .strict();

export const generateThumbnailRequestSchema = z
  .object({
    projectId: z.string().trim().min(1).max(80),
    projectType: z.enum(PROJECT_TYPES),
    conceptId: z.string().trim().min(1).max(64),
    brief: creativeBriefSchema,
    concept: rawThumbnailConceptSchema,
    settings: z
      .object({
        aspectRatio: z.literal('16:9'),
      })
      .strict()
      .optional(),
    turnstileToken: z.string().trim().max(2048).optional(),
  })
  .strict();

export function mapValidationError(body, zodError, { checkSection = false } = {}) {
  if (
    body &&
    typeof body === 'object' &&
    'brief' in body &&
    body.brief &&
    typeof body.brief === 'object' &&
    'projectType' in body.brief &&
    !PROJECT_TYPES.includes(body.brief.projectType)
  ) {
    return new AppError({
      code: ERROR_CODES.INVALID_PROJECT_TYPE,
      message: 'Project type must be song, music_video, or short_film.',
      status: 400,
      retryable: false,
    });
  }

  if (
    checkSection &&
    body &&
    typeof body === 'object' &&
    'section' in body &&
    !REGENERABLE_SECTIONS.includes(body.section)
  ) {
    return new AppError({
      code: ERROR_CODES.INVALID_SECTION,
      message: 'Requested section is not supported for regeneration.',
      status: 400,
      retryable: false,
    });
  }

  if (
    body &&
    typeof body === 'object' &&
    'projectType' in body &&
    !PROJECT_TYPES.includes(body.projectType)
  ) {
    return new AppError({
      code: ERROR_CODES.INVALID_PROJECT_TYPE,
      message: 'Project type must be song, music_video, or short_film.',
      status: 400,
      retryable: false,
    });
  }

  const firstIssue = zodError.issues[0];
  const path = firstIssue?.path?.length ? `${firstIssue.path.join('.')}: ` : '';
  return new AppError({
    code: ERROR_CODES.INVALID_REQUEST,
    message: `Invalid request payload (${path}${firstIssue?.message || 'validation failed'}).`,
    status: 400,
    retryable: false,
  });
}

export function normalizeReleasePackage(raw) {
  const validated = rawReleasePackageSchema.parse(raw);
  return {
    titles: validated.titles.map((text, idx) => ({
      id: `title_${idx + 1}`,
      text,
    })),
    selectedTitleId: 'title_1',
    description: validated.description,
    hashtags: validated.hashtags,
    keywords: validated.keywords,
    thumbnailConcepts: validated.thumbnailConcepts.map((concept, idx) => ({
      id: `concept_${idx + 1}`,
      name: concept.name,
      visualDirection: concept.visualDirection,
      subject: concept.subject,
      environment: concept.environment,
      lighting: concept.lighting,
      colorPalette: concept.colorPalette,
      composition: concept.composition,
      emotionalTone: concept.emotionalTone,
      textOverlaySuggestion: concept.textOverlaySuggestion,
      textPlacement: concept.textPlacement,
      imagePrompt: concept.imagePrompt,
    })),
    pinnedComment: validated.pinnedComment,
    generatedAt: new Date().toISOString(),
  };
}
