import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountRequestError } from '../../../account/errors.js';
import { NBSP } from '../../../game/labels/constants.js';
import { buildGame, buildGames } from '../../../history/test-utils.js';
import { GameTable } from './GameTable.jsx';

/** What `useGameHistory` gives for an account of one game, with what a test changes. */
function buildHistory(changes = {}) {
  return {
    pages: [[buildGame()]],
    total: 1,
    readAt: Date.parse('2026-12-20T15:00:00.000Z'),
    hasMore: false,
    isLoadingMore: false,
    moreError: null,
    loadMore: vi.fn(),
    ...changes,
  };
}

/** The table and its heading, which names it. */
function Harness({ history }) {
  return (
    <>
      <h1 id="title">Historique des parties</h1>
      <GameTable history={history} labelledBy="title" />
    </>
  );
}

/** Reads the texts of the cells, row by row, the headers first. */
function readRows() {
  const table = screen.getByRole('table', { name: 'Historique des parties' });
  return within(table)
    .getAllByRole('row')
    .map((row) => [...row.children].map(({ textContent }) => textContent));
}

const FIRST_PAGE = buildGames(10);
const [ELEVENTH_GAME] = buildGames(11).slice(10);

describe('GameTable', () => {
  it('shows a game a row, with its result, its opponent, its mode, its ending and its day', () => {
    const local = { mode: 'local', level: null, playerColor: null };
    const games = [
      buildGame(),
      buildGame({ ...local, id: 'game-2', result: 'black', endReason: 'resignation' }),
    ];

    render(<Harness history={buildHistory({ pages: [games], total: 2 })} />);

    expect(readRows()).toEqual([
      ['Résultat', 'Adversaire', 'Mode', 'Fin', 'Date'],
      ['Victoire', `Ordinateur niv.${NBSP}4`, 'Ordinateur', 'Mat', 'Aujourd’hui'],
      ['Noirs gagnent', 'Joueur local', 'Local', 'Abandon', 'Aujourd’hui'],
    ]);
    expect(document.querySelector('time').getAttribute('datetime')).toBe(
      '2026-12-20T12:00:00.000Z'
    );
  });

  it.each([
    [{ result: 'white' }, 'ec-badge--win'],
    [{ result: 'black' }, 'ec-badge--loss'],
    [{ result: 'draw' }, 'ec-badge--draw'],
    [{ mode: 'local', result: 'white', playerColor: null }, 'ec-badge--draw'],
    [{ mode: 'local', result: 'black', playerColor: null }, 'ec-badge--draw'],
  ])('colors the result of %o', (changes, className) => {
    render(<Harness history={buildHistory({ pages: [[buildGame(changes)]] })} />);

    expect(document.querySelector('.ec-badge').classList.contains(className)).toBe(true);
  });

  it('has no pages under ten games or fewer', () => {
    render(<Harness history={buildHistory({ pages: [FIRST_PAGE], total: 10 })} />);

    expect(readRows()).toHaveLength(11);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(/Page/)).toBeNull();
  });

  it('asks for the second page, and shows it once it is there', () => {
    const history = buildHistory({ pages: [FIRST_PAGE], total: 11, hasMore: true });
    const { rerender } = render(<Harness history={history} />);
    const previous = screen.getByRole('button', { name: 'Précédent' });
    const next = screen.getByRole('button', { name: 'Suivant' });
    expect(screen.getByRole('status').textContent).toBe('Page 1 sur 2');
    expect(previous.getAttribute('aria-disabled')).toBe('true');
    expect(next.getAttribute('aria-disabled')).toBeNull();

    fireEvent.click(previous);
    expect(history.loadMore).not.toHaveBeenCalled();
    fireEvent.click(next);
    expect(history.loadMore).toHaveBeenCalledTimes(1);
    rerender(<Harness history={{ ...history, isLoadingMore: true }} />);
    expect(screen.getByRole('status').textContent).toBe('Page 1 sur 2');
    expect(document.querySelector('.game-table').getAttribute('aria-busy')).toBe('true');

    const complete = { ...history, pages: [FIRST_PAGE, [ELEVENTH_GAME]], hasMore: false };
    rerender(<Harness history={complete} />);
    expect(screen.getByRole('status').textContent).toBe('Page 2 sur 2');
    expect(readRows()).toHaveLength(2);
    expect(next.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(next);
    expect(screen.getByRole('status').textContent).toBe('Page 2 sur 2');
    fireEvent.click(previous);
    expect(screen.getByRole('status').textContent).toBe('Page 1 sur 2');
    fireEvent.click(next);
    expect(screen.getByRole('status').textContent).toBe('Page 2 sur 2');
    expect(history.loadMore).toHaveBeenCalledTimes(1);
  });

  it('keeps its page when the next one does not come, and asks again', () => {
    const history = buildHistory({
      pages: [FIRST_PAGE],
      total: 11,
      hasMore: true,
      moreError: new AccountRequestError({ code: 'NETWORK_ERROR' }),
    });
    render(<Harness history={history} />);

    expect(screen.getByRole('alert').textContent).toContain('Pas de connexion internet');
    expect(readRows()).toHaveLength(11);
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));

    expect(history.loadMore).toHaveBeenCalledTimes(1);
  });
});
