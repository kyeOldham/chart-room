import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('Chart Room app', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('opens on Today and can start the first lesson and answer a question', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Meet the 1' })).toBeInTheDocument();
    expect(screen.getByText('0 of 50 XP today')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Unit 1, Read the Chart\. 0 of 3 lessons done\. Up next\./ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /start today's session/i }));

    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'In the key of C, which chord is the 1?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'C' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Nice ear.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Question 2 of 5')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'In the key of G, which chord is the 1?' })).toBeInTheDocument();
  });

  it('navigates between the four main rooms', async () => {
    const user = userEvent.setup();
    render(<App />);

    const openRoom = async (name: string) => {
      // Both the desktop rail and the mobile tab bar are in the DOM; CSS hides one per viewport.
      await user.click(screen.getAllByRole('button', { name })[0]);
    };

    await openRoom('Lessons');
    expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
    expect(screen.getByText('0 of 12 sessions done')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lesson 1, Meet the 1/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Lesson 2, The 4 and the 5/ })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /Free play off/i }));
    expect(screen.getByRole('button', { name: /Free play on/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lesson 2, The 4 and the 5/ })).toBeEnabled();

    await openRoom('Ear Gym');
    expect(screen.getByRole('heading', { level: 1, name: 'Ear Gym' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'No numbers. Just your ears.' })).toBeInTheDocument();

    await openRoom('Chord Lab');
    expect(screen.getByRole('heading', { level: 1, name: 'Chord Lab' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Play six minor chord\. Em minor/i })).toBeInTheDocument();
  });
});
