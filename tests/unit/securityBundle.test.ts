import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN_SECRET_PATTERNS = [
  'GEMINI_API_KEY',
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ACCOUNT_ID',
  'TURNSTILE_SECRET_KEY',
  'VITE_GEMINI',
  'VITE_CLOUDFLARE',
  'replace_with_your_',
];

function collectFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(full));
    } else if (/\.(ts|tsx|js|css|html)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe('Security: Frontend source and production bundle secret check', () => {
  it('never references server-side secrets or unsafe HTML injection in src/', () => {
    const srcFiles = collectFiles(path.resolve(process.cwd(), 'src'));
    expect(srcFiles.length).toBeGreaterThan(0);

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const pattern of [...FORBIDDEN_SECRET_PATTERNS, 'dangerouslySetInnerHTML']) {
        expect(content, `${pattern} found in ${file}`).not.toContain(pattern);
      }
    }
  });

  it('never leaks server-side secret names or placeholders in dist/ assets', () => {
    const distFiles = collectFiles(path.resolve(process.cwd(), 'dist'));
    if (distFiles.length === 0) return;

    for (const file of distFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const pattern of FORBIDDEN_SECRET_PATTERNS) {
        expect(content, `${pattern} found in bundle ${file}`).not.toContain(pattern);
      }
    }
  });
});
