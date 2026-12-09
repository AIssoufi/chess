import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GameStatus } from './GameStatus.jsx';

/** Reads the status as its class, and its parts after the dot. */
function readStatus(container) {
  const status = container.querySelector('p');
  const parts = [...status.children].slice(1).map((part) => [part.className, part.textContent]);
  return { className: status.className, parts };
}

describe('GameStatus', () => {
  it('says the title of the status, then its detail after a dot, beside a dot that pulses', () => {
    const status = { title: 'Aux noirs de jouer', detail: 'le roi noir est en échec' };
    const { container } = render(<GameStatus status={status} />);

    expect(container.querySelector('.game-status__dot').getAttribute('aria-hidden')).toBe('true');
    expect(readStatus(container)).toEqual({
      className: 'game-status',
      parts: [
        ['game-status__title', 'Aux noirs de jouer'],
        ['game-status__detail', '· le roi noir est en échec'],
      ],
    });
  });

  it('shows a spinner in place of the dot while the other player thinks', () => {
    const { container, rerender } = render(
      <GameStatus status={{ title: 'L’ordinateur réfléchit…', detail: null, isPending: true }} />
    );

    expect(container.querySelector('.game-status__spinner').getAttribute('aria-hidden')).toBe(
      'true'
    );
    expect(container.querySelector('.game-status__dot')).toBeNull();

    rerender(<GameStatus status={{ title: 'À vous de jouer', detail: null }} />);

    expect(container.querySelector('.game-status__spinner')).toBeNull();
    expect(container.querySelector('.game-status__dot')).not.toBeNull();
  });

  it('marks the end of the game, which stops the dot', () => {
    const { container } = render(
      <GameStatus status={{ title: 'Les noirs gagnent', detail: null }} isOver />
    );

    expect(readStatus(container)).toEqual({
      className: 'game-status game-status--over',
      parts: [['game-status__title', 'Les noirs gagnent']],
    });
  });

  it('becomes the line of a phone when compact', () => {
    const { container } = render(
      <GameStatus status={{ title: 'Aux blancs de jouer', detail: null }} isCompact isOver />
    );

    expect(readStatus(container).className).toBe(
      'game-status game-status--compact game-status--over'
    );
  });

  it.each([undefined, null, {}, { title: null, detail: '' }])(
    'says nothing for the status %j',
    (status) => {
      const { container } = render(<GameStatus status={status} />);

      expect(readStatus(container).parts).toEqual([['game-status__title', '']]);
    }
  );
});
