import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { playGame } from '../../game/test-utils.js';
import { MoveList } from './MoveList.jsx';

describe('MoveList', () => {
  it('says that no move was played, without props', () => {
    render(<MoveList />);

    const section = screen.getByRole('region', { name: 'Coups' });
    expect(within(section).getByText('Aucun coup joué')).toBeDefined();
    expect(within(section).queryByRole('list')).toBeNull();
  });

  it('numbers the moves by turn and marks the last one', () => {
    const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
    render(<MoveList moves={moves} />);

    const list = screen.getByRole('list', { name: 'Coups' });
    const turns = within(list).getAllByRole('listitem');
    expect(turns.map((turn) => turn.textContent)).toEqual(['1.e4e5', '2.Cf3']);
    const current = list.querySelector('[aria-current="true"]');
    expect(current.textContent).toBe('Cf3');
    expect(current.className).toBe('ec-move ec-move--current');
    expect(list.querySelectorAll('.ec-move--current')).toHaveLength(1);
    expect(list.tabIndex).toBe(0);
  });

  it('marks the move of black when it is the last one', () => {
    const { moves } = playGame(['e2e4', 'e7e5']);
    render(<MoveList moves={moves} />);

    expect(document.querySelector('[aria-current="true"]').textContent).toBe('e5');
  });

  it('scrolls to the last move when a move is played', () => {
    const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
    const { rerender } = render(<MoveList moves={moves.slice(0, 2)} />);
    const list = screen.getByRole('list');
    Object.defineProperty(list, 'scrollHeight', { value: 480, configurable: true });

    rerender(<MoveList moves={moves} />);

    expect(list.scrollTop).toBe(480);
  });

  describe('in a sheet', () => {
    it('shows the list alone, named « Coups », with the rows of a sheet', () => {
      const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
      render(<MoveList moves={moves} isInSheet />);

      expect(screen.queryByRole('region')).toBeNull();
      expect(screen.queryByRole('heading')).toBeNull();
      const list = screen.getByRole('list', { name: 'Coups' });
      expect(list.getAttribute('aria-labelledby')).toBeNull();
      expect(list.className).toBe('ec-moves move-list__moves move-list__moves--sheet');
      expect(list.textContent).toBe('1.e4e52.Cf3');
      expect(list.tabIndex).toBe(0);
    });

    it('says that no move was played, without a list', () => {
      render(<MoveList isInSheet />);

      expect(screen.getByText('Aucun coup joué').className).toBe('move-list__empty');
      expect(screen.queryByRole('list')).toBeNull();
      expect(screen.queryByRole('region')).toBeNull();
    });

    it('scrolls to the last move as it opens', () => {
      const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
      const { rerender } = render(<MoveList moves={moves.slice(0, 2)} isInSheet />);
      const list = screen.getByRole('list');
      Object.defineProperty(list, 'scrollHeight', { value: 240, configurable: true });

      rerender(<MoveList moves={moves} isInSheet />);

      expect(list.scrollTop).toBe(240);
    });
  });
});
