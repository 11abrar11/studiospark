import { useRef } from 'react';
import { Download, Eye, Image as ImageIcon, Upload, Wand2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import './thumbnail-studio.css';

interface CanvasToolbarProps {
  compactPreview: boolean;
  isGeneratingImage: boolean;
  isExporting: boolean;
  isSample?: boolean;
  hasArtwork: boolean;
  onToggleCompactPreview: () => void;
  onGenerateArtwork: () => void;
  onUseSampleArtwork: () => void;
  onUploadArtwork: (file: File) => void;
  onExportPng: (buttonEl: HTMLButtonElement | null) => void;
}

export function CanvasToolbar({
  compactPreview,
  isGeneratingImage,
  isExporting,
  isSample = false,
  hasArtwork,
  onToggleCompactPreview,
  onGenerateArtwork,
  onUseSampleArtwork,
  onUploadArtwork,
  onExportPng,
}: CanvasToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="studio-toolbar" role="toolbar" aria-label="Thumbnail studio actions">
      <div className="studio-toolbar__group">
        {!isSample && (
          <Button
            variant="secondary"
            size="sm"
            loading={isGeneratingImage}
            icon={<Wand2 size={14} aria-hidden="true" />}
            onClick={onGenerateArtwork}
          >
            {hasArtwork ? 'Regenerate Artwork' : 'Generate Artwork'}
          </Button>
        )}

        <Button
          variant="ghost"
          size="sm"
          icon={<ImageIcon size={14} aria-hidden="true" />}
          onClick={onUseSampleArtwork}
        >
          Use Sample Artwork
        </Button>

        <Button
          variant="ghost"
          size="sm"
          icon={<Upload size={14} aria-hidden="true" />}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload Artwork
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Upload replacement artwork"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadArtwork(file);
            }
            e.target.value = '';
          }}
        />
      </div>

      <div className="studio-toolbar__group">
        <Button
          variant="ghost"
          size="sm"
          icon={<Eye size={14} aria-hidden="true" />}
          onClick={onToggleCompactPreview}
        >
          {compactPreview ? 'Full Studio Scale' : 'Feed Scale Preview'}
        </Button>

        <button
          ref={exportBtnRef}
          type="button"
          disabled={isExporting}
          className="ui-button ui-button--primary ui-button--md"
          onClick={() => onExportPng(exportBtnRef.current)}
        >
          <Download size={15} aria-hidden="true" />
          {isExporting ? 'Exporting...' : 'Export PNG (1280×720)'}
        </button>
      </div>
    </div>
  );
}
