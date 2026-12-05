import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/app/App';
import { createSampleProject } from '../../src/lib/sample/sampleProject';
import { clearAllIndexedDbData } from '../../src/lib/storage/indexedDbRepo';

describe('Phase 9 End-to-End Journeys', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    window.localStorage.clear();
    await clearAllIndexedDbData();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('Journey B, C & E: Generates package from brief, edits description, regenerates only titles, and recovers cleanly from image API failure', async () => {
    const samplePkg = createSampleProject().releasePackage!;
    const user = userEvent.setup({ delay: null });

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();

      if (url === '/api/generate-package') {
        return new Response(
          JSON.stringify({
            success: true,
            data: samplePkg,
            requestId: 'req_test_pkg',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url === '/api/regenerate-section') {
        return new Response(
          JSON.stringify({
            success: true,
            section: 'titles',
            data: [
              { id: 'title_1', text: 'Regenerated Title 1' },
              { id: 'title_2', text: 'Regenerated Title 2' },
              { id: 'title_3', text: 'Regenerated Title 3' },
              { id: 'title_4', text: 'Regenerated Title 4' },
              { id: 'title_5', text: 'Regenerated Title 5' },
            ],
            requestId: 'req_test_regen',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url === '/api/generate-thumbnail') {
        return new Response(
          JSON.stringify({
            success: false,
            error: {
              code: 'PROVIDER_UNAVAILABLE',
              message: 'Cloudflare Workers AI is temporarily busy.',
              retryable: true,
            },
            requestId: 'req_img_fail',
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response('Not found', { status: 404 });
    }) as typeof fetch;

    window.history.pushState({}, '', '/create');
    render(<App />);

    // Create release from brief
    await user.type(screen.getByLabelText(/Project name/i), 'Midnight Horizon');
    await user.click(screen.getByRole('button', { name: /Generate Release Package/i }));

    // Arrives at workspace with generated package
    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: 'Midnight Horizon' })).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // Manually edit description
    const descArea = screen.getByLabelText('YouTube video description') as HTMLTextAreaElement;
    await user.click(descArea);
    await user.clear(descArea);
    if (descArea.value !== '') {
      descArea.setSelectionRange(0, descArea.value.length);
      await user.keyboard('{Backspace}');
    }
    await waitFor(() => expect(descArea.value).toBe(''), { timeout: 3000 });
    await user.type(descArea, 'My custom edited release description.');

    // Regenerate ONLY titles
    const regenButtons = screen.getAllByRole('button', { name: /^Regenerate$/i });
    await user.click(regenButtons[0]!);
    await user.click(screen.getByRole('button', { name: /Generate New Titles/i }));

    await waitFor(
      () => {
        expect((screen.getByLabelText('Edit title option 1') as HTMLInputElement).value).toBe(
          'Regenerated Title 1'
        );
      },
      { timeout: 5000 }
    );

    // Custom description was preserved!
    expect((screen.getByLabelText('YouTube video description') as HTMLTextAreaElement).value).toBe(
      'My custom edited release description.'
    );

    // Attempt artwork generation -> fails safely without losing release package
    await user.click(screen.getByRole('button', { name: /Generate Artwork/i }));
    await waitFor(
      () => {
        expect(screen.getByText(/Artwork generation did not complete/i)).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // Return to Release Package tab -> custom description still intact!
    await user.click(screen.getByRole('tab', { name: /Release Package/i }));
    expect((screen.getByLabelText('YouTube video description') as HTMLTextAreaElement).value).toBe(
      'My custom edited release description.'
    );
  });
});
