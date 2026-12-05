import { Link } from 'react-router-dom';
import { Keyboard, Layers, Sparkles } from 'lucide-react';
import { buttonClassName } from '../../components/ui/Button';
import { StudioLogo } from '../../components/ui/StudioLogo';

export function HelpPage() {
  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }} className="animate-fade-up">
      <div
        style={{
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border-default)',
          background:
            'radial-gradient(500px 260px at 18% 45%, rgba(183, 243, 107, 0.06), transparent 68%), linear-gradient(155deg, #0b0b0b 0%, #050505 100%)',
          boxShadow: 'var(--shadow-lg), var(--glass-highlight)',
          padding: '32px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '32px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '8px',
            flexShrink: 0,
          }}
        >
          <StudioLogo size="showcase" showReflection interactive />
        </div>

        <div style={{ flex: '1 1 300px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', margin: '0 0 8px' }}>
            About StudioSpark
          </h1>
          <p style={{ margin: '0 0 16px', color: 'var(--text-secondary)', fontSize: '0.9375rem', lineHeight: 1.6 }}>
            StudioSpark brings release copywriting, visual concept development, AI thumbnail artwork
            generation, 1280 × 720 typography composition, and one-click ZIP export into a single
            creative studio.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <Link to="/create" className={buttonClassName({ variant: 'primary', size: 'sm' })}>
              <Sparkles size={14} aria-hidden="true" />
              Create a Release
            </Link>
            <Link to="/sample" className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
              Explore Sample
            </Link>
          </div>
        </div>
      </div>

      <section className="release-card" aria-labelledby="workflow-guide-heading">
        <h2 id="workflow-guide-heading" className="release-card__title">
          <Layers size={18} color="#B7F36B" aria-hidden="true" />
          Release Workflow
        </h2>
        <ol style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.75, fontSize: '0.9375rem' }}>
          <li>Choose your release type (Song, Music Video, or Short Film) and enter a short creative brief.</li>
          <li>Generate a structured YouTube release package via Google Gemini through secure server-side Netlify Functions.</li>
          <li>Edit any section directly, copy individual pieces, or regenerate one section without touching the others.</li>
          <li>Pick one of three visual concepts and generate clean 16:9 background artwork via Cloudflare Workers AI (FLUX.1 Schnell).</li>
          <li>Compose typography in the Thumbnail Studio, export a 1280 × 720 PNG, or bundle everything into one ZIP with <strong>Export Complete Project</strong>.</li>
        </ol>
      </section>

      <section className="release-card" aria-labelledby="shortcuts-heading">
        <h2 id="shortcuts-heading" className="release-card__title">
          <Keyboard size={18} color="#B7F36B" aria-hidden="true" />
          Keyboard Controls &amp; Boundaries
        </h2>
        <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: 1.75, fontSize: '0.9375rem' }}>
          <li><strong style={{ color: 'var(--text-primary)' }}>Thumbnail Canvas:</strong> Focus a text layer and press Arrow keys to nudge by 6px, or <code style={{ fontFamily: 'var(--font-mono)' }}>Shift + Arrow</code> for 20px steps.</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Dialogs:</strong> Press <code style={{ fontFamily: 'var(--font-mono)' }}>Escape</code> to dismiss confirmation modals.</li>
          <li><strong style={{ color: 'var(--text-primary)' }}>Product Scope:</strong> StudioSpark prepares release packages, PNG thumbnails, and complete ZIP exports; it does not directly publish to YouTube or sync projects across browsers.</li>
        </ul>
      </section>
    </div>
  );
}
