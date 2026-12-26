import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountRequestError } from '../../../account/errors.js';
import { buildGame, buildGames } from '../../../history/test-utils.js';
import { GameList } from './GameList.jsx';

const GAMES = buildGames(11);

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

/** The list and its heading, which names it. */
function Harness({ history }) {
  return (
    <>
      <h1 id="title">Historique des parties</h1>
      <GameList history={history} labelledBy="title" />
    </>
  );
}

/** The rows of the list. */
function getRows() {
  const list = screen.getByRole('list', { name: 'Historique des parties' });
  return within(list).getAllByRole('listitem');
}

describe('GameList', () => {
  it('shows a game a line, with its result, its opponent, its mode, its ending and its day', () => {
    const local = { mode: 'local', level: null, playerColor: null };
    const games = [
      buildGame({ result: 'black' }),
      buildGame({ ...local, id: 'game-2', result: 'white' }),
      buildGame({ ...local, id: 'game-3', result: 'draw', endReason: 'agreement' }),
    ];

    render(<Harness history={buildHistory({ pages: [games], total: 3 })} />);

    const [computer, whiteWins, draw] = getRows();
    expect(within(computer).getByText('Défaite')).toBeDefined();
    expect(within(computer).getByText('Ordinateur niv. 4')).toBeDefined();
    expect(within(computer).getByText('Ordinateur · Mat')).toBeDefined();
    expect(within(computer).getByText('Aujourd’hui').getAttribute('datetime')).toBe(
      '2026-12-20T12:00:00.000Z'
    );
    expect(within(whiteWins).getByText('Joueur local')).toBeDefined();
    expect(within(whiteWins).getByText('Local · Blancs gagnent · Mat')).toBeDefined();
    expect(within(draw).getByText('Local · Accord')).toBeDefined();
  });

  it('has no button under ten games or fewer', () => {
    render(<Harness history={buildHistory({ pages: [GAMES.slice(0, 10)], total: 10 })} />);

    expect(getRows()).toHaveLength(10);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('adds the next games under the ten first ones', () => {
    const history = buildHistory({ pages: [GAMES.slice(0, 10)], total: 11, hasMore: true });
    const { rerender } = render(<Harness history={history} />);
    expect(screen.getByRole('status').textContent).toBe('10 sur 11');

    fireEvent.click(screen.getByRole('button', { name: 'Afficher 10 parties de plus' }));
    expect(history.loadMore).toHaveBeenCalledTimes(1);
    rerender(<Harness history={{ ...history, isLoadingMore: true }} />);
    expect(document.querySelector('.game-list').getAttribute('aria-busy')).toBe('true');

    const pages = [GAMES.slice(0, 10), GAMES.slice(10)];
    rerender(<Harness history={{ ...history, pages, hasMore: false }} />);
    expect(getRows()).toHaveLength(11);
    expect(screen.getByRole('status').textContent).toBe('11 sur 11');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps the games read when the next ones do not come, and asks again', () => {
    const history = buildHistory({
      pages: [GAMES.slice(0, 10)],
      total: 11,
      hasMore: true,
      moreError: new AccountRequestError({ code: 'NETWORK_ERROR' }),
    });
    render(<Harness history={history} />);

    expect(screen.getByRole('alert').textContent).toContain('Pas de connexion internet');
    expect(getRows()).toHaveLength(10);
    fireEvent.click(screen.getByRole('button', { name: 'Afficher 10 parties de plus' }));

    expect(history.loadMore).toHaveBeenCalledTimes(1);
  });
});
