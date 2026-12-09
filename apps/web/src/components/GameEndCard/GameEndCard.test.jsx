import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameEndCard } from './GameEndCard.jsx';

describe('GameEndCard', () => {
  it('shows the caption, the result and how the game ended', () => {
    render(
      <GameEndCard
        caption="Partie locale · Sans limite"
        title="Les noirs gagnent"
        subtitle="Échec et mat en 2 coups."
        isWin
      />
    );

    const card = screen.getByRole('region', { name: 'Les noirs gagnent' });
    const title = within(card).getByRole('heading', { level: 2 });
    expect(title.className).toBe('game-end-card__title game-end-card__title--win');
    expect(within(card).getByText('Partie locale · Sans limite')).toBeDefined();
    expect(within(card).getByText('Échec et mat en 2 coups.')).toBeDefined();
  });

  it('shows a draw without the color of a win', () => {
    render(<GameEndCard title="Pat" />);

    expect(screen.getByRole('heading', { level: 2 }).className).toBe('game-end-card__title');
  });

  it('calls onReplay and onReview', () => {
    const onReplay = vi.fn();
    const onReview = vi.fn();
    render(<GameEndCard onReplay={onReplay} onReview={onReview} />);

    fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Revoir' }));

    expect(onReplay).toHaveBeenCalledTimes(1);
    expect(onReview).toHaveBeenCalledTimes(1);
  });

  it('renders empty texts and buttons that do nothing, without props', () => {
    render(<GameEndCard />);

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('');
    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
      fireEvent.click(screen.getByRole('button', { name: 'Revoir' }));
    }).not.toThrow();
  });

  it('gives the focus to « Rejouer » when asked to, and leaves it alone otherwise', () => {
    const { unmount } = render(<GameEndCard title="Nulle" />);

    expect(document.activeElement).toBe(document.body);
    unmount();

    render(<GameEndCard title="Nulle" focusesReplay />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Rejouer' }));
  });
});
