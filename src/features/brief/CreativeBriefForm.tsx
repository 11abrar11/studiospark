import { useState } from 'react';
import { Plus, Save, Sparkles, X } from 'lucide-react';
import type { CreativeBrief, ProjectType } from '../../types/project';
import { BRIEF_LIMITS, creativeBriefSchema } from '../../lib/validation/schemas';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { ProjectTypeSelector } from './ProjectTypeSelector';
import { AdditionalInstructions } from './AdditionalInstructions';
import './brief.css';

const SUGGESTED_MOODS = [
  'Cinematic',
  'Atmospheric',
  'Melancholic',
  'Uplifting',
  'Intimate',
  'Mysterious',
  'Energetic',
  'Nostalgic',
  'Raw',
  'Dreamy',
];

const PLACEHOLDERS_BY_TYPE: Record<
  ProjectType,
  {
    name: string;
    genre: string;
    story: string;
    audience: string;
    creator: string;
  }
> = {
  song: {
    name: 'e.g., After the Rain',
    genre: 'e.g., Indie Pop, Lo-Fi R&B, Synthwave',
    story:
      'What inspired the song? Share the core feeling, theme, or sonic atmosphere...',
    audience: 'e.g., Listeners who enjoy warm late-night indie tracks',
    creator: 'e.g., Aarav',
  },
  music_video: {
    name: 'e.g., City of Echoes',
    genre: 'e.g., Alternative Electronic, Hip-Hop Visual',
    story:
      'Describe the visual concept, setting, or narrative arc unfolding on screen...',
    audience: 'e.g., Fans of atmospheric music videos and visual storytelling',
    creator: 'e.g., Kaelen Vance',
  },
  short_film: {
    name: 'e.g., The Last Letter',
    genre: 'e.g., Drama, Sci-Fi Thriller, Documentary',
    story:
      'Outline the premise, central conflict, and mood without spoiling key twists...',
    audience: 'e.g., Viewers interested in independent narrative cinema',
    creator: 'e.g., Director or studio name',
  },
};

interface CreativeBriefFormProps {
  initialBrief: CreativeBrief;
  isSubmitting: boolean;
  onSaveDraft: (brief: CreativeBrief) => void;
  onGenerate: (brief: CreativeBrief) => void;
}

export function CreativeBriefForm({
  initialBrief,
  isSubmitting,
  onSaveDraft,
  onGenerate,
}: CreativeBriefFormProps) {
  const [projectType, setProjectType] = useState<ProjectType>(initialBrief.projectType);
  const [projectName, setProjectName] = useState(initialBrief.projectName);
  const [genre, setGenre] = useState(initialBrief.genre ?? '');
  const [story, setStory] = useState(initialBrief.story ?? '');
  const [moods, setMoods] = useState<string[]>(initialBrief.mood ?? []);
  const [customMood, setCustomMood] = useState('');
  const [targetAudience, setTargetAudience] = useState(initialBrief.targetAudience ?? '');
  const [language, setLanguage] = useState(initialBrief.language ?? 'English');
  const [creatorName, setCreatorName] = useState(initialBrief.creatorName ?? '');
  const [additionalInstructions, setAdditionalInstructions] = useState(
    initialBrief.additionalInstructions ?? ''
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const placeholders = PLACEHOLDERS_BY_TYPE[projectType];

  const toggleMood = (mood: string) => {
    setMoods((prev) => {
      if (prev.includes(mood)) {
        return prev.filter((item) => item !== mood);
      }
      if (prev.length >= BRIEF_LIMITS.moodCountMax) return prev;
      return [...prev, mood];
    });
  };

  const addCustomMood = () => {
    const trimmed = customMood.trim();
    if (!trimmed) return;
    if (trimmed.length > BRIEF_LIMITS.moodItemMax) return;
    if (!moods.includes(trimmed) && moods.length < BRIEF_LIMITS.moodCountMax) {
      setMoods((prev) => [...prev, trimmed]);
    }
    setCustomMood('');
  };

  const buildBrief = (): CreativeBrief => ({
    projectName: projectName.trim(),
    projectType,
    ...(genre.trim() ? { genre: genre.trim() } : {}),
    ...(story.trim() ? { story: story.trim() } : {}),
    ...(moods.length > 0 ? { mood: moods } : {}),
    ...(targetAudience.trim() ? { targetAudience: targetAudience.trim() } : {}),
    ...(language.trim() ? { language: language.trim() } : {}),
    ...(creatorName.trim() ? { creatorName: creatorName.trim() } : {}),
    ...(additionalInstructions.trim()
      ? { additionalInstructions: additionalInstructions.trim() }
      : {}),
  });

  const validateAndRun = (callback: (brief: CreativeBrief) => void) => {
    const brief = buildBrief();
    const parsed = creativeBriefSchema.safeParse(brief);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    callback(parsed.data);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        validateAndRun(onGenerate);
      }}
      noValidate
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
    >
      <section className="brief-section" aria-labelledby="step-project-type">
        <h2 id="step-project-type" className="brief-section__title">
          1. Choose what you are releasing
        </h2>
        <ProjectTypeSelector
          value={projectType}
          onChange={setProjectType}
          error={errors.projectType}
        />
      </section>

      <section className="brief-section" aria-labelledby="step-brief-details">
        <h2 id="step-brief-details" className="brief-section__title">
          2. Tell us about your release
        </h2>

        <div className="brief-grid-2">
          <Input
            label="Project name"
            requiredMark
            value={projectName}
            maxLength={BRIEF_LIMITS.projectNameMax}
            showCount
            placeholder={placeholders.name}
            error={errors.projectName}
            onChange={(e) => {
              setProjectName(e.target.value);
              if (errors.projectName) setErrors((prev) => ({ ...prev, projectName: '' }));
            }}
          />

          <Input
            label="Artist or creator"
            optionalMark
            value={creatorName}
            maxLength={BRIEF_LIMITS.creatorNameMax}
            placeholder={placeholders.creator}
            error={errors.creatorName}
            onChange={(e) => setCreatorName(e.target.value)}
          />
        </div>

        <div className="brief-grid-2">
          <Input
            label="Genre or style"
            optionalMark
            value={genre}
            maxLength={BRIEF_LIMITS.genreMax}
            placeholder={placeholders.genre}
            error={errors.genre}
            onChange={(e) => setGenre(e.target.value)}
          />

          <Input
            label="Language"
            optionalMark
            value={language}
            maxLength={BRIEF_LIMITS.languageMax}
            placeholder="e.g., English, Hindi, Instrumental"
            error={errors.language}
            onChange={(e) => setLanguage(e.target.value)}
          />
        </div>

        <Textarea
          label="Story, theme, or concept"
          optionalMark
          value={story}
          maxLength={BRIEF_LIMITS.storyMax}
          showCount
          placeholder={placeholders.story}
          error={errors.story}
          onChange={(e) => setStory(e.target.value)}
        />

        <div className="ui-field">
          <div className="ui-field__header">
            <span className="ui-field__label">Mood &amp; atmosphere</span>
            <span className="ui-field__optional">
              Optional ({moods.length}/{BRIEF_LIMITS.moodCountMax})
            </span>
          </div>

          <div className="mood-chips" role="group" aria-label="Mood presets">
            {SUGGESTED_MOODS.map((item) => {
              const selected = moods.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selected}
                  className={`mood-chip ${selected ? 'mood-chip--selected' : ''}`}
                  onClick={() => toggleMood(item)}
                >
                  {item}
                </button>
              );
            })}
            {moods
              .filter((m) => !SUGGESTED_MOODS.includes(m))
              .map((custom) => (
                <button
                  key={custom}
                  type="button"
                  aria-pressed="true"
                  className="mood-chip mood-chip--selected"
                  onClick={() => toggleMood(custom)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                  {custom} <X size={12} aria-hidden="true" />
                </button>
              ))}
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '6px', maxWidth: '340px' }}>
            <input
              type="text"
              className="ui-input"
              aria-label="Add custom mood"
              placeholder="Add custom mood..."
              value={customMood}
              maxLength={BRIEF_LIMITS.moodItemMax}
              onChange={(e) => setCustomMood(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomMood();
                }
              }}
              style={{ padding: '8px 12px', fontSize: '0.875rem' }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={addCustomMood}
              icon={<Plus size={14} aria-hidden="true" />}
            >
              Add
            </Button>
          </div>
        </div>

        <Input
          label="Target audience"
          optionalMark
          value={targetAudience}
          maxLength={BRIEF_LIMITS.targetAudienceMax}
          placeholder={placeholders.audience}
          error={errors.targetAudience}
          onChange={(e) => setTargetAudience(e.target.value)}
        />

        <AdditionalInstructions
          value={additionalInstructions}
          onChange={setAdditionalInstructions}
          error={errors.additionalInstructions}
        />

        <div className="brief-actions">
          <p className="brief-privacy-note">
            Your brief is stored locally and sent to the configured AI provider only when you click
            Generate.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              icon={<Save size={15} aria-hidden="true" />}
              onClick={() => validateAndRun(onSaveDraft)}
            >
              Save Draft
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isSubmitting}
              icon={<Sparkles size={16} aria-hidden="true" />}
            >
              Generate Release Package
            </Button>
          </div>
        </div>
      </section>
    </form>
  );
}
