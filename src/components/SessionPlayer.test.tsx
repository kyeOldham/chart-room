import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Exercise } from '../data/curriculum';
import { SessionPlayer, type SessionConfig } from './SessionPlayer';

function makeChoice(id: string, prompt: string, options: string[], answer: string): Exercise {
  return {
    kind: 'choice',
    id,
    prompt,
    options,
    answer,
    explanation: `Explanation for ${id}: the correct answer is ${answer}.`,
  };
}

const BUILD_EXERCISE: Exercise = {
  kind: 'build',
  id: 'test-build',
  prompt: 'Build 1–4–5.',
  helper: 'Tap the numbers in order.',
  target: ['1', '4', '5'],
  tokens: ['5', '4', '1', '6m'],
  mode: 'numbers',
  explanation: 'The chart is 1–4–5.',
};

function makeSession(exercises: Exercise[]): SessionConfig {
  return {
    kind: 'lesson',
    sessionId: 'test-session',
    title: 'Test session',
    exercises,
    completionXp: 15,
    xpPerCorrect: 10,
    perfectBonus: 10,
  };
}

function renderPlayer(session: SessionConfig) {
  const onComplete = vi.fn();
  const onExit = vi.fn();
  const onNext = vi.fn();
  const onToggleMuted = vi.fn();

  render(
    <SessionPlayer
      session={session}
      muted={false}
      onToggleMuted={onToggleMuted}
      onExit={onExit}
      onComplete={onComplete}
      primaryAction={{ label: 'Next lesson', onClick: onNext }}
      secondaryAction={{ label: 'Back to path', onClick: onExit }}
    />,
  );

  return { onComplete, onExit, onNext, onToggleMuted };
}

describe('SessionPlayer', () => {
  it('runs a clean two-question session and awards the perfect bonus', async () => {
    const user = userEvent.setup();
    const { onComplete, onNext } = renderPlayer(
      makeSession([
        makeChoice('q1', 'In C, which chord is the 1?', ['C', 'F', 'G', 'Am'], 'C'),
        BUILD_EXERCISE,
      ]),
    );

    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'C' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('Nice ear.')).toBeInTheDocument();
    expect(screen.getByText('Explanation for q1: the correct answer is C.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Build 1–4–5.' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Place 1' }));
    await user.click(screen.getByRole('button', { name: 'Place 4' }));
    await user.click(screen.getByRole('button', { name: 'Place 5' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText("That's the move.")).toBeInTheDocument();
    expect(screen.getByText('The chart is 1–4–5.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'See results' }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith({
      kind: 'lesson',
      sessionId: 'test-session',
      firstTryCorrect: 2,
      total: 2,
      accuracy: 1,
      xp: 45,
    });

    expect(screen.getByRole('heading', { name: 'Clean take.' })).toBeInTheDocument();
    expect(screen.getByText('+45 XP')).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(screen.getByText('4 / 4')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next lesson' }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('costs a take on a wrong answer, lets the learner retry, and records no first-try credit', async () => {
    const user = userEvent.setup();
    const { onComplete } = renderPlayer(
      makeSession([makeChoice('q1', 'In C, which chord is the 1?', ['C', 'F', 'G', 'Am'], 'C')]),
    );

    await user.click(screen.getByRole('button', { name: 'F' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('Not quite. Give it another pass.')).toBeInTheDocument();
    expect(screen.getByText('3 of 4 takes left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'F' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    expect(screen.queryByText('Explanation for q1: the correct answer is C.')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'C' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('Nice ear.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See results' }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith({
      kind: 'lesson',
      sessionId: 'test-session',
      firstTryCorrect: 0,
      total: 1,
      accuracy: 0,
      xp: 15,
    });
    expect(screen.getByRole('heading', { name: "That's a wrap." })).toBeInTheDocument();
    expect(screen.getByText('+15 XP')).toBeInTheDocument();
    expect(screen.getByText('0 / 1')).toBeInTheDocument();
  });

  it('cuts the session when all takes are gone and lets the learner run it back', async () => {
    const user = userEvent.setup();
    const exercise = makeChoice('q', 'In C, which chord is the 1?', ['C', 'F', 'G', 'Am'], 'C');
    const { onComplete } = renderPlayer(makeSession([exercise, exercise, exercise, exercise]));

    for (let question = 0; question < 3; question += 1) {
      await user.click(screen.getByRole('button', { name: 'F' }));
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await user.click(screen.getByRole('button', { name: 'C' }));
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await user.click(screen.getByRole('button', { name: 'Continue' }));
    }

    expect(screen.getByText('Question 4 of 4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'F' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('That was your last take.')).toBeInTheDocument();
    expect(screen.getByText('0 of 4 takes left')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'See results' }));
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Out of takes.' })).toBeInTheDocument();
    expect(screen.getByText('0 of 4')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Question 1 of 4')).toBeInTheDocument();
    expect(screen.getByText('4 of 4 takes left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'F' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'C' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('recognises the matching progression in a listening question', async () => {
    const user = userEvent.setup();
    const listen: Exercise = {
      kind: 'listen',
      id: 'test-listen',
      prompt: 'Which progression did you hear?',
      helper: 'Key of G. Four bars, one chord per bar.',
      audio: { key: 'G', progression: ['1', '5', '6m', '4'], autoplay: true },
      options: [
        ['1', '4', '5', '1'],
        ['1', '5', '6m', '4'],
        ['1', '6m', '4', '5'],
      ],
      answer: ['1', '5', '6m', '4'],
      explanation: 'That is 1–5–6m–4 in G: G–D–Em–C.',
    };
    const { onComplete } = renderPlayer(makeSession([listen]));

    expect(screen.getByRole('heading', { name: 'Which progression did you hear?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Play the audio example/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '1 – 5 – 6m – 4' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('That is 1–5–6m–4 in G: G–D–Em–C.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See results' }));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ firstTryCorrect: 1, total: 1, accuracy: 1, xp: 35 }),
    );
  });

  it('marks a wrong build and lets the learner swap pieces', async () => {
    const user = userEvent.setup();
    const { onComplete } = renderPlayer(makeSession([BUILD_EXERCISE]));

    await user.click(screen.getByRole('button', { name: 'Place 6m' }));
    await user.click(screen.getByRole('button', { name: 'Place 4' }));
    await user.click(screen.getByRole('button', { name: 'Place 5' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));

    expect(screen.getByText('Not quite. Give it another pass.')).toBeInTheDocument();
    expect(screen.getByText('3 of 4 takes left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Slot 1: 6m. Tap to remove.' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Slot 1: 6m. Tap to remove.' }));
    await user.click(screen.getByRole('button', { name: 'Place 1' }));

    expect(screen.getByRole('button', { name: 'Slot 1: 1. Tap to remove.' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Nice ear.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See results' }));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ firstTryCorrect: 0, total: 1, accuracy: 0, xp: 15 }),
    );
  });
});
