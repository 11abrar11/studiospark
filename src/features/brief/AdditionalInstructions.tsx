import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Textarea } from '../../components/ui/Textarea';
import { BRIEF_LIMITS } from '../../lib/validation/schemas';
import './brief.css';

interface AdditionalInstructionsProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function AdditionalInstructions({
  value,
  onChange,
  error,
}: AdditionalInstructionsProps) {
  const [expanded, setExpanded] = useState(Boolean(value.trim()));

  return (
    <div className="expandable-panel">
      <button
        type="button"
        className="expandable-toggle"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        <span>Additional Creative Instructions (Optional)</span>
        {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
      </button>

      {expanded && (
        <div style={{ marginTop: '12px' }}>
          <Textarea
            label="Creative guidance or constraints"
            optionalMark
            value={value}
            maxLength={BRIEF_LIMITS.additionalInstructionsMax}
            showCount
            error={error}
            hint="Share tone notes, things to avoid, or visual preferences. No technical prompts required."
            placeholder="e.g., Keep the writing understated and avoid cliché hype words. Leave clean space on the left for thumbnail text."
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
