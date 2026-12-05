import { describe, expect, it } from 'vitest';
import {
  BRIEF_LIMITS,
  creativeBriefSchema,
  releasePackageSchema,
} from '../../src/lib/validation/schemas';
import { createSampleProject } from '../../src/lib/sample/sampleProject';

describe('Phase 2: CreativeBrief & ReleasePackage validation', () => {
  it('accepts valid song, music_video, and short_film briefs with empty optional fields', () => {
    for (const projectType of ['song', 'music_video', 'short_film'] as const) {
      const result = creativeBriefSchema.safeParse({
        projectName: `Valid ${projectType}`,
        projectType,
      });
      expect(result.success).toBe(true);
    }
  });

  it('rejects missing projectName, invalid projectType, and oversized fields', () => {
    expect(
      creativeBriefSchema.safeParse({ projectName: '   ', projectType: 'song' }).success
    ).toBe(false);

    expect(
      creativeBriefSchema.safeParse({
        projectName: 'Test',
        projectType: 'podcast',
      }).success
    ).toBe(false);

    expect(
      creativeBriefSchema.safeParse({
        projectName: 'A'.repeat(BRIEF_LIMITS.projectNameMax + 1),
        projectType: 'song',
      }).success
    ).toBe(false);

    expect(
      creativeBriefSchema.safeParse({
        projectName: 'Test',
        projectType: 'song',
        unexpectedField: 'hack',
      }).success
    ).toBe(false);
  });

  it('validates the built-in sample project release package against the strict schema', () => {
    const sample = createSampleProject();
    expect(sample.releasePackage).toBeDefined();
    const result = releasePackageSchema.safeParse(sample.releasePackage);
    expect(result.success).toBe(true);
  });

  it('rejects release packages with wrong array counts or malformed tags', () => {
    const sample = createSampleProject();
    const pkg = sample.releasePackage!;

    expect(
      releasePackageSchema.safeParse({
        ...pkg,
        titles: pkg.titles.slice(0, 4),
      }).success
    ).toBe(false);

    expect(
      releasePackageSchema.safeParse({
        ...pkg,
        hashtags: ['nohash', ...pkg.hashtags.slice(1)],
      }).success
    ).toBe(false);

    expect(
      releasePackageSchema.safeParse({
        ...pkg,
        keywords: ['#invalidKeyword', ...pkg.keywords.slice(1)],
      }).success
    ).toBe(false);
  });
});
