import { Clapperboard, Film, Music } from 'lucide-react';
import type { ProjectType } from '../../types/project';
import './brief.css';

interface ProjectTypeSelectorProps {
  value: ProjectType;
  onChange: (value: ProjectType) => void;
  error?: string;
}

const PROJECT_TYPE_OPTIONS: Array<{
  value: ProjectType;
  title: string;
  description: string;
  icon: typeof Music;
}> = [
  {
    value: 'song',
    title: 'Song / Music Release',
    description:
      'Focus on musical identity, genre, emotional resonance, listening experience, and artist presence.',
    icon: Music,
  },
  {
    value: 'music_video',
    title: 'Music Video',
    description:
      'Emphasise visual narrative, central imagery, cinematography, mood, and how music meets picture.',
    icon: Clapperboard,
  },
  {
    value: 'short_film',
    title: 'Short Film',
    description:
      'Highlight premise, characters, atmospheric tension, and viewer curiosity without spoiling the ending.',
    icon: Film,
  },
];

export function ProjectTypeSelector({ value, onChange, error }: ProjectTypeSelectorProps) {
  return (
    <div>
      <div className="project-type-grid" role="radiogroup" aria-label="Project type">
        {PROJECT_TYPE_OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={`type-card ${selected ? 'type-card--selected' : ''}`}
            >
              <span className="type-card__visual" aria-hidden="true">
                <Icon size={20} />
              </span>
              <span className="type-card__title">{option.title}</span>
              <span className="type-card__desc">{option.description}</span>
            </button>
          );
        })}
      </div>
      {error && (
        <p className="ui-field__error" role="alert" style={{ marginTop: '8px' }}>
          {error}
        </p>
      )}
    </div>
  );
}
