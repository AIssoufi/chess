import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ComputerPreview } from './ComputerPreview.jsx';

describe('ComputerPreview', () => {
  it('shows the starting position as a picture, and names the opponent with its level', () => {
    render(<ComputerPreview level={7} />);

    const board = screen.getByRole('img', { name: 'Échiquier, position de départ' });
    expect(board.querySelectorAll('.ec-piece')).toHaveLength(32);
    expect(document.querySelector('.computer-preview__card').textContent).toBe(
      'Ordinateur, niveau 7'
    );
    expect(document.querySelector('.computer-preview__avatar').getAttribute('aria-hidden')).toBe(
      'true'
    );
  });

  it.each([
    ['no level', undefined],
    ['a level out of range', 0],
    ['a level as text', '2'],
  ])('shows the default level, 4, for %s', (_case, level) => {
    render(<ComputerPreview level={level} />);

    expect(document.querySelector('.computer-preview__name').textContent).toBe(
      'Ordinateur, niveau 4'
    );
  });
});
