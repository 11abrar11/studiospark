import { Link } from 'react-router-dom';
import { ArrowRight, Film, Image as ImageIcon, Layers, Music, PlayCircle, Sparkles } from 'lucide-react';
import { buttonClassName } from '../../components/ui/Button';
import { StudioLogo } from '../../components/ui/StudioLogo';
import './home.css';

export function HeroSection() {
  return (
    <section className="studio-hero" aria-labelledby="hero-heading">
      <div>
        <div className="studio-hero__eyebrow">
          <Sparkles size={14} aria-hidden="true" />
          <span>StudioSpark Release Studio</span>
        </div>

        <h1 id="hero-heading" className="studio-hero__title">
          Your creative studio.
          <br />
          Powered by AI.
        </h1>

        <p className="studio-hero__subtitle">
          Turn your creative ideas into release-ready content, concepts and cinematic thumbnails.
        </p>

        <div className="studio-hero__actions">
          <Link to="/create" className={buttonClassName({ variant: 'primary', size: 'lg' })}>
            <ArrowRight size={17} aria-hidden="true" />
            Create a Release
          </Link>
          <Link to="/sample" className={buttonClassName({ variant: 'secondary', size: 'lg' })}>
            <PlayCircle size={17} aria-hidden="true" />
            Explore Sample
          </Link>
        </div>

        <div className="studio-hero__meta">
          <span className="studio-hero__meta-item">
            <Music size={14} aria-hidden="true" />
            Songs &amp; Singles
          </span>
          <span className="studio-hero__meta-item">
            <Film size={14} aria-hidden="true" />
            Music Videos &amp; Short Films
          </span>
          <span className="studio-hero__meta-item">
            <Layers size={14} aria-hidden="true" />
            Complete ZIP Release Export
          </span>
        </div>
      </div>

      <div className="studio-hero__stage" aria-label="Release production workflow overview">
        <div className="studio-hero__stage-logo">
          <StudioLogo size="hero" showReflection interactive />
        </div>

        <div className="studio-hero__stage-header">
          <span>RELEASE PIPELINE // 16:9</span>
          <div className="studio-hero__waveform" aria-hidden="true">
            <span style={{ height: '35%' }} />
            <span style={{ height: '75%' }} />
            <span style={{ height: '55%' }} />
            <span style={{ height: '95%' }} />
            <span style={{ height: '65%' }} />
            <span style={{ height: '40%' }} />
          </div>
        </div>

        <div className="studio-hero__preview-steps">
          <div className="studio-hero__step-row">
            <span className="studio-hero__step-label">
              <Sparkles size={15} color="#B7F36B" aria-hidden="true" />
              Structured YouTube Copy
            </span>
            <span className="studio-hero__step-tag">5 titles • tags • comment</span>
          </div>
          <div className="studio-hero__step-row">
            <span className="studio-hero__step-label">
              <Layers size={15} color="#B7F36B" aria-hidden="true" />
              3 Visual Art Directions
            </span>
            <span className="studio-hero__step-tag">palette • framing • mood</span>
          </div>
          <div className="studio-hero__step-row">
            <span className="studio-hero__step-label">
              <ImageIcon size={15} color="#B7F36B" aria-hidden="true" />
              1280 × 720 Thumbnail Studio
            </span>
            <span className="studio-hero__step-tag">AI art + custom typography</span>
          </div>
        </div>
      </div>
    </section>
  );
}
