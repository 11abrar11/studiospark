import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/app/App';

describe('Phase 5, 7 & Refinement: Sample Workspace, Thumbnail Studio, Logo & ZIP Export', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders canonical StudioSpark logo with reflection, allows editing, PNG export, and complete ZIP export', async () => {
    const user = userEvent.setup({ delay: null });
    window.history.pushState({}, '', '/sample');

    const mockCtx = {
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillRect: () => {},
      drawImage: () => {},
      save: () => {},
      restore: () => {},
      measureText: (t: string) => ({ width: t.length * 10 }),
      fillText: () => {},
      strokeText: () => {},
      fillStyle: '',
      strokeStyle: '',
      font: '',
      textBaseline: 'top',
      textAlign: 'left',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      lineWidth: 1,
      lineJoin: 'round',
    };
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx) as unknown as typeof origGetContext;
    HTMLCanvasElement.prototype.toBlob = vi.fn((cb: BlobCallback) => {
      cb(new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }));
    });
    const origCreateObjUrl = URL.createObjectURL;
    const origRevokeObjUrl = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-export-url');
    URL.revokeObjectURL = vi.fn();

    try {
      render(<App />);

      // Verify canonical PNG logo and its decorative reflection
      const logoImgs = screen.getAllByAltText(/StudioSpark — Dream, Edit, Share/i);
      expect(logoImgs.length).toBeGreaterThanOrEqual(1);
      expect(logoImgs[0]).toHaveAttribute('src', '/assets/studiospark-logo.png');
      expect(screen.getAllByTestId('studio-logo-reflection').length).toBeGreaterThanOrEqual(1);

      expect(screen.getByRole('heading', { name: 'City of Echoes' })).toBeInTheDocument();
      expect(screen.getByText(/Sample Studio • Zero API Credits/i)).toBeInTheDocument();

      // Verify Export Complete Project buttons are visible
      const zipButtons = screen.getAllByRole('button', { name: /Export Complete Project/i });
      expect(zipButtons.length).toBeGreaterThanOrEqual(1);

      // Edit title option 1 inline
      const titleInput = screen.getByLabelText('Edit title option 1') as HTMLInputElement;
      await user.clear(titleInput);
      await user.type(titleInput, 'City of Echoes — Director Cut');
      expect(titleInput.value).toBe('City of Echoes — Director Cut');

      // Click Export Complete Project
      await user.click(zipButtons[0]!);
      await waitFor(
        () => {
          expect(
            screen.getByText(/Release package ZIP exported|Complete project exported!/i)
          ).toBeInTheDocument();
        },
        { timeout: 5000 }
      );

      // Switch to Thumbnail Studio tab
      await user.click(screen.getByRole('tab', { name: /Thumbnail Studio/i }));

      // Export Complete Project remains visible in Thumbnail Studio
      expect(
        screen.getByRole('button', { name: /Export Complete Project/i })
      ).toBeInTheDocument();

      const mainCanvas = screen.getByLabelText('16:9 thumbnail composition canvas');
      expect(mainCanvas).toHaveAttribute('width', '1280');
      expect(mainCanvas).toHaveAttribute('height', '720');

      const reflection = screen.getByTestId('thumbnail-reflection-layer');
      expect(reflection).toBeInTheDocument();
      expect(reflection).toHaveAttribute('aria-hidden', 'true');

      // Individual PNG Export still works cleanly
      await user.click(screen.getByRole('button', { name: /Export PNG \(1280×720\)/i }));
      await waitFor(() => {
        expect(screen.getByText(/Thumbnail exported successfully\./i)).toBeInTheDocument();
      });
    } finally {
      HTMLCanvasElement.prototype.getContext = origGetContext;
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      URL.createObjectURL = origCreateObjUrl;
      URL.revokeObjectURL = origRevokeObjUrl;
    }
  });
});
