import { z } from 'zod';

export const PROJECT_TYPES = ['song', 'music_video', 'short_film'] as const;

export const REGENERABLE_SECTIONS = [
  'titles',
  'description',
  'hashtags',
  'keywords',
  'thumbnailConcepts',
  'pinnedComment',
] as const;

export const BRIEF_LIMITS = {
  projectNameMax: 120,
  genreMax: 80,
  storyMax: 1500,
  moodItemMax: 40,
  moodCountMax: 10,
  targetAudienceMax: 240,
  languageMax: 60,
  creatorNameMax: 100,
  additionalInstructionsMax: 600,
} as const;

export const projectTypeSchema = z.enum(PROJECT_TYPES, {
  message: 'Please select Song, Music Video, or Short Film.',
});

export const creativeBriefSchema = z
  .object({
    projectName: z
      .string()
      .trim()
      .min(1, 'Project name is required.')
      .max(
        BRIEF_LIMITS.projectNameMax,
        `Project name must be ${BRIEF_LIMITS.projectNameMax} characters or fewer.`
      ),
    projectType: projectTypeSchema,
    genre: z
      .string()
      .trim()
      .max(BRIEF_LIMITS.genreMax, `Genre must be ${BRIEF_LIMITS.genreMax} characters or fewer.`)
      .optional(),
    story: z
      .string()
      .trim()
      .max(
        BRIEF_LIMITS.storyMax,
        `Story or concept must be ${BRIEF_LIMITS.storyMax} characters or fewer.`
      )
      .optional(),
    mood: z
      .array(z.string().trim().min(1).max(BRIEF_LIMITS.moodItemMax))
      .max(BRIEF_LIMITS.moodCountMax, `Select up to ${BRIEF_LIMITS.moodCountMax} moods.`)
      .optional(),
    targetAudience: z
      .string()
      .trim()
      .max(
        BRIEF_LIMITS.targetAudienceMax,
        `Target audience must be ${BRIEF_LIMITS.targetAudienceMax} characters or fewer.`
      )
      .optional(),
    language: z
      .string()
      .trim()
      .max(
        BRIEF_LIMITS.languageMax,
        `Language must be ${BRIEF_LIMITS.languageMax} characters or fewer.`
      )
      .optional(),
    creatorName: z
      .string()
      .trim()
      .max(
        BRIEF_LIMITS.creatorNameMax,
        `Artist or creator name must be ${BRIEF_LIMITS.creatorNameMax} characters or fewer.`
      )
      .optional(),
    additionalInstructions: z
      .string()
      .trim()
      .max(
        BRIEF_LIMITS.additionalInstructionsMax,
        `Additional instructions must be ${BRIEF_LIMITS.additionalInstructionsMax} characters or fewer.`
      )
      .optional(),
  })
  .strict();

export const titleOptionSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    text: z.string().trim().min(1).max(200),
  })
  .strict();

export const thumbnailConceptSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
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

export const releasePackageSchema = z
  .object({
    titles: z.array(titleOptionSchema).length(5),
    selectedTitleId: z.string().trim().min(1).max(64).optional(),
    description: z.string().trim().min(1).max(5000),
    hashtags: z
      .array(
        z
          .string()
          .trim()
          .min(2)
          .max(60)
          .refine((val) => val.startsWith('#'), 'Hashtags must start with #.')
      )
      .length(10),
    keywords: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(80)
          .refine((val) => !val.startsWith('#'), 'Keywords must not start with #.')
      )
      .length(15),
    thumbnailConcepts: z.array(thumbnailConceptSchema).length(3),
    pinnedComment: z.string().trim().min(1).max(1500),
    generatedAt: z.string().trim().min(1),
  })
  .strict();
