import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/app/App';

describe('Phase 1: AppShell and HomeScreen', () => {
  it('renders StudioSpark home screen with primary CTAs and empty project state', () => {
    window.localStorage.clear();
    window.history.pushState({}, '', '/');

    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Your creative studio\. Powered by AI\./i })
    ).toBeInTheDocument();
    const createLinks = screen.getAllByRole('link', { name: /Create a Release/i });
    expect(createLinks.length).toBeGreaterThanOrEqual(1);
    expect(createLinks[0]).toHaveAttribute('href', '/create');

    const sampleLinks = screen.getAllByRole('link', { name: /Explore Sample/i });
    expect(sampleLinks.length).toBeGreaterThanOrEqual(1);
    expect(sampleLinks[0]).toHaveAttribute('href', '/sample');

    expect(screen.getByText(/Your studio bench is clear/i)).toBeInTheDocument();
  });

  it('navigates via the sidebar links', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');

    render(<App />);

    await user.click(screen.getByRole('link', { name: /My Projects/i }));
    expect(screen.getByRole('heading', { name: /My Projects/i })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /^Home$/i }));
    expect(
      screen.getByRole('heading', { name: /Your creative studio\. Powered by AI\./i })
    ).toBeInTheDocument();
  });
});
