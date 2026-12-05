import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/app/App';

describe('Phase 2 & 3: Creative Brief Builder and Project Library', () => {
  it('validates required project name and saves a draft project locally', async () => {
    window.localStorage.clear();
    const user = userEvent.setup();
    window.history.pushState({}, '', '/create');

    render(<App />);

    // Submitting empty form shows validation error
    await user.click(screen.getByRole('button', { name: /Generate Release Package/i }));
    expect(screen.getByText(/Project name is required/i)).toBeInTheDocument();

    // Select Short Film & fill name + save draft
    await user.click(screen.getByRole('radio', { name: /Short Film/i }));
    await user.type(screen.getByLabelText(/Project name/i), 'The Last Letter');
    await user.click(screen.getByRole('button', { name: /Save Draft/i }));

    // Navigates to workspace and persists in localStorage
    await user.click(screen.getByRole('link', { name: /My Projects/i }));
    expect(screen.getByRole('heading', { name: 'The Last Letter' })).toBeInTheDocument();
    expect(screen.getAllByText('Short Film').length).toBeGreaterThanOrEqual(2);
  });
});
