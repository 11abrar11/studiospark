import './ui.css';

export type StudioLogoSize = 'sidebar' | 'hero' | 'compact' | 'showcase';

interface StudioLogoProps {
  size?: StudioLogoSize;
  showReflection?: boolean;
  interactive?: boolean;
  alt?: string;
}

export function StudioLogo({
  size = 'sidebar',
  showReflection = true,
  interactive = false,
  alt = 'StudioSpark — Dream, Edit, Share',
}: StudioLogoProps) {
  return (
    <div
      className={`studio-logo studio-logo--${size} ${
        interactive ? 'studio-logo--interactive' : ''
      }`.trim()}
    >
      <div className="studio-logo__frame">
        <img
          src="/assets/studiospark-logo.png"
          alt={alt}
          className="studio-logo__img"
        />
      </div>

      {showReflection && (
        <div
          className="studio-logo__reflection"
          aria-hidden="true"
          data-testid="studio-logo-reflection"
        >
          <img
            src="/assets/studiospark-logo.png"
            alt=""
            className="studio-logo__reflection-img"
          />
        </div>
      )}
    </div>
  );
}
