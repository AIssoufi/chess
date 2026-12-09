import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { playGame } from '../../game/test-utils.js';
import { MoveList } from './MoveList.jsx';

/** The moves of the first two turns of an Italian game, then the first move of the third. */
const ITALIAN = Object.freeze(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4']);

/** The names of the buttons that go through the moves, in their order. */
const NAVIGATION_NAMES = Object.freeze([
  'Premier coup',
  'Coup précédent',
  'Coup suivant',
  'Dernier coup',
]);

/**
 * Places an element on the screen, as jsdom, which lays nothing out, cannot.
 *
 * @param {object} params
 * @param {Element} params.element The element.
 * @param {number} params.top Its top, in pixels.
 * @param {number} params.height Its height.
 */
function placeElement({ element, top, height }) {
  element.getBoundingClientRect = () => ({ top, bottom: top + height, height });
}

/** Reads which buttons of the navigation are disabled, by their name. */
function readDisabledButtons() {
  return NAVIGATION_NAMES.filter(
    (name) => screen.getByRole('button', { name }).getAttribute('aria-disabled') === 'true'
  );
}

describe('MoveList', () => {
  it('says that no move was played, without props nor navigation', () => {
    render(<MoveList />);

    const section = screen.getByRole('region', { name: 'Coups' });
    expect(within(section).getByText('Aucun coup joué')).toBeDefined();
    expect(within(section).queryByRole('list')).toBeNull();
    expect(within(section).queryByRole('button')).toBeNull();
  });

  it('numbers the moves by turn, each a button, and marks the last one', () => {
    const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
    render(<MoveList moves={moves} />);

    const list = screen.getByRole('list', { name: 'Coups' });
    const turns = within(list).getAllByRole('listitem');
    expect(turns.map((turn) => turn.textContent)).toEqual(['1.e4e5', '2.Cf3']);
    const buttons = within(list).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(['e4', 'e5', 'Cf3']);
    const current = list.querySelector('[aria-current="true"]');
    expect(current.textContent).toBe('Cf3');
    expect(current.className).toBe('ec-move ec-move--current move-list__move');
    expect(list.querySelectorAll('.ec-move--current')).toHaveLength(1);
    expect(buttons.map((button) => button.tabIndex)).toEqual([-1, -1, 0]);
    expect(list.hasAttribute('tabindex')).toBe(false);
  });

  it('marks the move of black when it is the last one', () => {
    const { moves } = playGame(['e2e4', 'e7e5']);
    render(<MoveList moves={moves} />);

    expect(document.querySelector('[aria-current="true"]').textContent).toBe('e5');
  });

  it('marks the move shown, which the Tab key reaches in place of the last one', () => {
    const { moves } = playGame(ITALIAN);
    render(<MoveList moves={moves} shownPly={2} />);

    const current = screen.getByRole('button', { name: 'e5' });
    expect(current.getAttribute('aria-current')).toBe('true');
    expect(current.tabIndex).toBe(0);
    expect(screen.getByRole('button', { name: 'Fc4' }).getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('button', { name: 'Fc4' }).tabIndex).toBe(-1);
    expect(document.querySelectorAll('.ec-move--current')).toHaveLength(1);
  });

  it.each([
    ['past the last move', 9],
    ['before the first move', 0],
    ['not whole', 1.5],
    ['a string', '2'],
    ['null', null],
  ])('marks the last move for a move shown %s', (_, shownPly) => {
    const { moves } = playGame(ITALIAN);
    render(<MoveList moves={moves} shownPly={shownPly} />);

    expect(document.querySelector('[aria-current="true"]').textContent).toBe('Fc4');
  });

  it('shows the position of a move that the player presses', () => {
    const { moves } = playGame(ITALIAN);
    const onShowMove = vi.fn();
    render(<MoveList moves={moves} onShowMove={onShowMove} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cc6' }));

    expect(onShowMove).toHaveBeenCalledWith(4);
  });

  it('lets a move be pressed without onShowMove', () => {
    const { moves } = playGame(ITALIAN);
    render(<MoveList moves={moves} />);

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'e4' }))).not.toThrow();
    expect(() => fireEvent.keyDown(screen.getByRole('list'), { key: 'Home' })).not.toThrow();
  });

  describe('with the keyboard', () => {
    it.each([
      ['ArrowLeft', 3, 'Cf3'],
      ['ArrowRight', 5, 'Fc4'],
      ['ArrowUp', 2, 'e5'],
      ['ArrowDown', 5, 'Fc4'],
      ['Home', 1, 'e4'],
      ['End', 5, 'Fc4'],
    ])('takes %s from the fourth move to the move %i, which takes the focus', (key, ply, name) => {
      const { moves } = playGame(ITALIAN);
      const onShowMove = vi.fn();
      render(<MoveList moves={moves} shownPly={4} onShowMove={onShowMove} />);
      const shown = screen.getByRole('button', { name: 'Cc6' });
      shown.focus();

      fireEvent.keyDown(shown, { key });

      expect(onShowMove).toHaveBeenCalledExactlyOnceWith(ply);
      expect(document.activeElement).toBe(screen.getByRole('button', { name }));
    });

    it('stays on the first and on the last move, past either end', () => {
      const { moves } = playGame(ITALIAN);
      const onShowMove = vi.fn();
      const { rerender } = render(<MoveList moves={moves} shownPly={1} onShowMove={onShowMove} />);
      const first = screen.getByRole('button', { name: 'e4' });

      fireEvent.keyDown(first, { key: 'ArrowLeft' });
      fireEvent.keyDown(first, { key: 'Home' });
      rerender(<MoveList moves={moves} onShowMove={onShowMove} />);
      fireEvent.keyDown(screen.getByRole('button', { name: 'Fc4' }), { key: 'ArrowRight' });

      expect(onShowMove).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fc4' }));
    });

    it('leaves the other keys and the shortcuts to the page', () => {
      const { moves } = playGame(ITALIAN);
      const onShowMove = vi.fn();
      render(<MoveList moves={moves} onShowMove={onShowMove} />);
      const last = screen.getByRole('button', { name: 'Fc4' });

      const isEnterKept = fireEvent.keyDown(last, { key: 'Enter' });
      const isShortcutKept = fireEvent.keyDown(last, { key: 'ArrowLeft', altKey: true });

      expect(isEnterKept).toBe(true);
      expect(isShortcutKept).toBe(true);
      expect(onShowMove).not.toHaveBeenCalled();
    });

    it('keeps the arrows from scrolling the page', () => {
      const { moves } = playGame(ITALIAN);
      render(<MoveList moves={moves} />);

      const isScrollKept = fireEvent.keyDown(screen.getByRole('button', { name: 'Fc4' }), {
        key: 'ArrowUp',
      });

      expect(isScrollKept).toBe(false);
    });
  });

  describe('its navigation', () => {
    it('offers the four buttons of the artboards under the list', () => {
      const { moves } = playGame(ITALIAN);
      render(<MoveList moves={moves} />);

      const section = screen.getByRole('region', { name: 'Coups' });
      const navigation = section.querySelector('.move-navigation');
      expect(navigation.previousElementSibling).toBe(screen.getByRole('list'));
      expect(
        within(navigation)
          .getAllByRole('button')
          .map((button) => button.getAttribute('aria-label'))
      ).toEqual(NAVIGATION_NAMES);
    });

    it('shows the first, the previous, the next and the last move', () => {
      const { moves } = playGame(ITALIAN);
      const onShowMove = vi.fn();
      render(<MoveList moves={moves} shownPly={3} onShowMove={onShowMove} />);

      for (const name of NAVIGATION_NAMES) fireEvent.click(screen.getByRole('button', { name }));

      expect(onShowMove.mock.calls).toEqual([[1], [2], [4], [5]]);
      expect(readDisabledButtons()).toEqual([]);
    });

    it('disables the steps back at the first move, and the steps on at the last one', () => {
      const { moves } = playGame(ITALIAN);
      const onShowMove = vi.fn();
      const { rerender } = render(<MoveList moves={moves} shownPly={1} onShowMove={onShowMove} />);

      expect(readDisabledButtons()).toEqual(['Premier coup', 'Coup précédent']);

      rerender(<MoveList moves={moves} onShowMove={onShowMove} />);

      expect(readDisabledButtons()).toEqual(['Coup suivant', 'Dernier coup']);
      fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));
      expect(onShowMove).not.toHaveBeenCalled();
    });
  });

  describe('its scroll', () => {
    it('scrolls to the last move when a move is played', () => {
      const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
      const { rerender } = render(<MoveList moves={moves.slice(0, 2)} />);
      const list = screen.getByRole('list');
      Object.defineProperty(list, 'scrollHeight', { value: 480, configurable: true });

      rerender(<MoveList moves={moves} />);

      expect(list.scrollTop).toBe(480);
    });

    it('scrolls up to the move shown, with room for its focus ring', () => {
      const { moves } = playGame(ITALIAN);
      const { rerender } = render(<MoveList moves={moves} />);
      const list = screen.getByRole('list');
      Object.defineProperty(list, 'clientHeight', { value: 80, configurable: true });
      list.scrollTop = 120;
      placeElement({ element: list, top: 100, height: 80 });
      placeElement({ element: screen.getByRole('button', { name: 'e4' }), top: 40, height: 30 });

      rerender(<MoveList moves={moves} shownPly={1} />);

      // The move starts 60 px into the list, 4 px under the room of its ring.
      expect(list.scrollTop).toBe(56);
    });

    it('leaves the scroll alone when the move shown is in sight', () => {
      const { moves } = playGame(ITALIAN);
      const { rerender } = render(<MoveList moves={moves} />);
      const list = screen.getByRole('list');
      Object.defineProperty(list, 'clientHeight', { value: 80, configurable: true });
      list.scrollTop = 40;
      placeElement({ element: list, top: 100, height: 80 });
      placeElement({ element: screen.getByRole('button', { name: 'Cc6' }), top: 130, height: 30 });

      rerender(<MoveList moves={moves} shownPly={4} />);

      expect(list.scrollTop).toBe(40);
    });

    it('keeps the move shown in sight while the game goes on behind it', () => {
      const { moves } = playGame(ITALIAN);
      const { rerender } = render(<MoveList moves={moves.slice(0, 4)} shownPly={1} />);
      const list = screen.getByRole('list');
      Object.defineProperty(list, 'scrollHeight', { value: 480, configurable: true });
      Object.defineProperty(list, 'clientHeight', { value: 80, configurable: true });
      list.scrollTop = 0;
      placeElement({ element: list, top: 100, height: 80 });
      placeElement({ element: screen.getByRole('button', { name: 'e4' }), top: 104, height: 30 });

      rerender(<MoveList moves={moves} shownPly={1} />);

      expect(list.scrollTop).toBe(0);
    });
  });

  it('gives the focus to the move shown as it appears, when asked to', () => {
    const { moves } = playGame(ITALIAN);
    render(<MoveList moves={moves} focusesShownMove />);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Fc4' }));
  });

  it('leaves the focus alone as it appears, unless asked to', () => {
    const { moves } = playGame(ITALIAN);
    render(<MoveList moves={moves} />);

    expect(document.activeElement).toBe(document.body);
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
      expect(list.nextElementSibling.className).toBe('move-navigation');
    });

    it('says that no move was played, without a list nor navigation', () => {
      render(<MoveList isInSheet />);

      expect(screen.getByText('Aucun coup joué').className).toBe('move-list__empty');
      expect(screen.queryByRole('list')).toBeNull();
      expect(screen.queryByRole('region')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('scrolls to the last move as it opens', () => {
      const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
      const { rerender } = render(<MoveList moves={moves.slice(0, 2)} isInSheet />);
      const list = screen.getByRole('list');
      Object.defineProperty(list, 'scrollHeight', { value: 240, configurable: true });

      rerender(<MoveList moves={moves} isInSheet />);

      expect(list.scrollTop).toBe(240);
    });

    it('stays in the sheet when it is said to stand in the column too', () => {
      const { moves } = playGame(['e2e4']);
      render(<MoveList moves={moves} isInSheet isInColumn />);

      expect(screen.getByRole('list').className).toBe(
        'ec-moves move-list__moves move-list__moves--sheet'
      );
      expect(screen.getByRole('button', { name: 'Dernier coup' })).toBeDefined();
    });
  });

  describe('in the column of a phone held sideways', () => {
    it('shows the list without its card nor a visible title, named « Coups »', () => {
      const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
      const { container } = render(<MoveList moves={moves} isInColumn />);

      expect(container.firstElementChild.className).toBe('move-list move-list--column');
      expect(screen.queryByRole('region')).toBeNull();
      expect(screen.queryByRole('heading')).toBeNull();
      const list = screen.getByRole('list', { name: 'Coups' });
      expect(list.className).toBe('ec-moves move-list__moves move-list__moves--column');
      expect(list.textContent).toBe('1.e4e52.Cf3');
    });

    it('shows the navigation only while a past move is shown', () => {
      const { moves } = playGame(ITALIAN);
      const onShowMove = vi.fn();
      const { rerender } = render(<MoveList moves={moves} onShowMove={onShowMove} isInColumn />);
      expect(screen.queryByRole('button', { name: 'Dernier coup' })).toBeNull();

      rerender(<MoveList moves={moves} shownPly={2} onShowMove={onShowMove} isInColumn />);
      fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));

      expect(onShowMove).toHaveBeenCalledWith(ITALIAN.length);
      expect(readDisabledButtons()).toEqual([]);
    });

    it('shows no navigation on the last move, given as its number', () => {
      const { moves } = playGame(ITALIAN);
      render(<MoveList moves={moves} shownPly={ITALIAN.length} isInColumn />);

      expect(screen.queryByRole('button', { name: 'Premier coup' })).toBeNull();
    });

    it('says that no move was played, in the column, without a list', () => {
      const { container } = render(<MoveList isInColumn />);

      expect(container.firstElementChild.className).toBe('move-list move-list--column');
      expect(screen.getByText('Aucun coup joué').className).toBe('move-list__empty');
      expect(screen.queryByRole('list')).toBeNull();
    });

    it('stays in its card for a value of the column that is not true', () => {
      render(<MoveList isInColumn="yes" />);

      expect(screen.getByRole('region', { name: 'Coups' }).className).toBe('ec-card move-list');
    });
  });
});
