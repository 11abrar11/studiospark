import { Archive, Check, Copy, FileDown, FileText } from 'lucide-react';
import { useState } from 'react';
import type { Project } from '../../types/project';
import type { ZipExportStage } from '../../lib/export/projectZipExport';
import { Button } from '../../components/ui/Button';
import './release.css';

interface ReleaseExportBarProps {
  project: Project;
  isExportingZip: boolean;
  zipExportStage: ZipExportStage | null;
  onExportCompleteZip: (sourceElement?: HTMLElement | null) => void;
  onCopyComplete: (text: string, label: string) => void;
  onExported: (fileName: string, sourceElement?: HTMLElement | null) => void;
}

export function formatReleasePackageMarkdown(project: Project): string {
  const pkg = project.releasePackage;
  if (!pkg) return '';

  const selectedTitle =
    pkg.titles.find((t) => t.id === pkg.selectedTitleId)?.text ?? pkg.titles[0]?.text ?? project.name;

  return [
    `# ${project.name} — YouTube Release Package`,
    '',
    `**Project Type:** ${project.projectType}`,
    `**Preferred Title:** ${selectedTitle}`,
    '',
    '## Title Options',
    ...pkg.titles.map((t, i) => `${i + 1}. ${t.text}${t.id === pkg.selectedTitleId ? ' *(Selected)*' : ''}`),
    '',
    '## Description',
    pkg.description,
    '',
    '## Hashtags',
    pkg.hashtags.join(' '),
    '',
    '## Search Keywords',
    pkg.keywords.join(', '),
    '',
    '## Pinned Comment',
    pkg.pinnedComment,
    '',
    '## Thumbnail Concepts',
    ...pkg.thumbnailConcepts.flatMap((c, i) => [
      `### ${i + 1}. ${c.name}`,
      `- **Visual Direction:** ${c.visualDirection}`,
      `- **Subject:** ${c.subject}`,
      `- **Environment:** ${c.environment}`,
      `- **Lighting:** ${c.lighting}`,
      `- **Composition:** ${c.composition}`,
      `- **Mood:** ${c.emotionalTone}`,
      `- **Suggested Text:** ${c.textOverlaySuggestion} (${c.textPlacement})`,
      '',
    ]),
  ].join('\n');
}

export function formatReleasePackagePlainText(project: Project): string {
  const pkg = project.releasePackage;
  if (!pkg) return '';
  const selectedTitle =
    pkg.titles.find((t) => t.id === pkg.selectedTitleId)?.text ?? pkg.titles[0]?.text ?? project.name;

  return [
    `${project.name.toUpperCase()} — YOUTUBE RELEASE PACKAGE`,
    '========================================',
    '',
    `SELECTED TITLE:\n${selectedTitle}`,
    '',
    'ALL TITLE OPTIONS:',
    ...pkg.titles.map((t, i) => `${i + 1}. ${t.text}`),
    '',
    `DESCRIPTION:\n${pkg.description}`,
    '',
    `HASHTAGS:\n${pkg.hashtags.join(' ')}`,
    '',
    `SEARCH KEYWORDS:\n${pkg.keywords.join(', ')}`,
    '',
    `PINNED COMMENT:\n${pkg.pinnedComment}`,
  ].join('\n');
}

function triggerTextFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ReleaseExportBar({
  project,
  isExportingZip,
  zipExportStage,
  onExportCompleteZip,
  onCopyComplete,
  onExported,
}: ReleaseExportBarProps) {
  const [copiedAll, setCopiedAll] = useState(false);

  if (!project.releasePackage) return null;

  const slug =
    project.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'studiospark-release';

  const handleCopyCompletePackage = () => {
    const pkg = project.releasePackage!;
    const selectedTitle =
      pkg.titles.find((t) => t.id === pkg.selectedTitleId)?.text ?? pkg.titles[0]?.text ?? '';
    const fullText = `${selectedTitle}\n\n${pkg.description}\n\n${pkg.hashtags.join(' ')}`;
    onCopyComplete(fullText, 'Complete YouTube Copy');
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1600);
  };

  return (
    <div className="export-bar" aria-label="Release package export actions">
      <div>
        <strong style={{ fontSize: '0.9375rem' }}>Export Release Materials</strong>
        <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
          {zipExportStage
            ? zipExportStage
            : 'Bundle your entire edited release package and thumbnail assets into one ZIP, or export individual files.'}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        <Button
          variant="primary"
          size="sm"
          loading={isExportingZip}
          icon={<Archive size={14} aria-hidden="true" />}
          onClick={(e) => onExportCompleteZip(e.currentTarget)}
        >
          {isExportingZip && zipExportStage ? zipExportStage : 'Export Complete Project'}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={copiedAll ? <Check size={14} color="#76D69B" /> : <Copy size={14} />}
          onClick={handleCopyCompletePackage}
        >
          {copiedAll ? 'Copied Copy Bundle' : 'Copy Full Copy'}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={<FileText size={14} aria-hidden="true" />}
          onClick={(e) => {
            const filename = `${slug}-release-package.md`;
            triggerTextFileDownload(
              filename,
              formatReleasePackageMarkdown(project),
              'text/markdown;charset=utf-8'
            );
            onExported(filename, e.currentTarget);
          }}
        >
          Export Markdown
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={<FileDown size={14} aria-hidden="true" />}
          onClick={(e) => {
            const filename = `${slug}-release-package.txt`;
            triggerTextFileDownload(
              filename,
              formatReleasePackagePlainText(project),
              'text/plain;charset=utf-8'
            );
            onExported(filename, e.currentTarget);
          }}
        >
          Export Plain Text
        </Button>
      </div>
    </div>
  );
}
