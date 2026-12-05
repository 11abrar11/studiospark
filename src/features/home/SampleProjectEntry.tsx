import { Link } from 'react-router-dom';
import { Compass, ArrowUpRight } from 'lucide-react';
import { buttonClassName } from '../../components/ui/Button';
import './home.css';

export function SampleProjectEntry() {
  return (
    <section className="sample-entry-card" aria-label="Sample project showcase">
      <div className="sample-entry-card__info">
        <div className="sample-entry-card__icon" aria-hidden="true">
          <Compass size={20} />
        </div>
        <div>
          <h2 className="sample-entry-card__title">Explore the interactive sample release</h2>
          <p className="sample-entry-card__desc">
            Inspect a complete music video release for &ldquo;City of Echoes&rdquo;—edit copy, switch
            thumbnail concepts, test typography, and export PNG artwork without using API credits.
          </p>
        </div>
      </div>

      <Link to="/sample" className={buttonClassName({ variant: 'secondary', size: 'md' })}>
        <ArrowUpRight size={16} aria-hidden="true" />
        Open Sample Studio
      </Link>
    </section>
  );
}
