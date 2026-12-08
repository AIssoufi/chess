import { describe, expect, it } from 'vitest';
import { GAME_OUTCOMES } from '../../constants.js';
import { FOOLS_MATE, REPETITION, STALEMATE, playGame } from '../../test-utils.js';
import { getLocalEnding, getLocalStatus } from './utils.js';

describe('getLocalEnding', () => {
  it('returns nothing while the game goes on', () => {
    expect(getLocalEnding(playGame(['e2e4']).view)).toBeNull();
  });

  it('names the winner of a checkmate and counts the moves of each side', () => {
    expect(getLocalEnding(playGame(FOOLS_MATE).view)).toEqual({
      title: 'Les noirs gagnent',
      subtitle: 'Échec et mat en 2 coups.',
      isWin: true,
    });
  });

  it('explains a stalemate with the side that cannot move', () => {
    expect(getLocalEnding(playGame(STALEMATE).view)).toEqual({
      title: 'Pat',
      subtitle: 'Les noirs n’ont plus de coup légal et ne sont pas en échec.',
      isWin: false,
    });
  });

  it('explains each other draw by its reason', () => {
    expect(getLocalEnding(playGame(REPETITION).view)).toEqual({
      title: 'Nulle',
      subtitle: 'Position répétée trois fois.',
      isWin: false,
    });

    const { view } = playGame([]);
    const overView = (drawReason) => ({
      ...view,
      isOver: true,
      outcome: { ...view.outcome, outcome: GAME_OUTCOMES.draw, drawReason },
    });
    expect(getLocalEnding(overView('fifty-move-rule')).subtitle).toBe(
      'Cinquante coups sans prise ni mouvement de pion.'
    );
    expect(getLocalEnding(overView('insufficient-material')).subtitle).toBe(
      'Matériel insuffisant pour mater.'
    );
    expect(getLocalEnding(overView('unknown')).subtitle).toBe('');
  });
});

describe('getLocalStatus', () => {
  it('says whose turn it is', () => {
    expect(getLocalStatus({ view: playGame([]).view, ending: null })).toEqual({
      title: 'Aux blancs de jouer',
      detail: null,
    });
    expect(getLocalStatus({ view: playGame(['e2e4']).view, ending: null }).title).toBe(
      'Aux noirs de jouer'
    );
  });

  it('adds that the king of the side to play is in check', () => {
    const { view } = playGame(['e2e4', 'f7f6', 'd1h5']);

    expect(getLocalStatus({ view, ending: null })).toEqual({
      title: 'Aux noirs de jouer',
      detail: 'le roi noir est en échec',
    });
  });

  it('names the white king in check too', () => {
    const { view } = playGame(['f2f3', 'e7e5', 'g2g4', 'f8b4', 'e2e3', 'd8h4']);

    expect(getLocalStatus({ view, ending: null })).toEqual({
      title: 'Aux blancs de jouer',
      detail: 'le roi blanc est en échec',
    });
  });

  it('says the check alone after a capture that gives check', () => {
    const { view } = playGame(['e2e4', 'e7e5', 'g1f3', 'd7d6', 'f1c4', 'h7h6', 'c4f7']);

    expect(getLocalStatus({ view, ending: null })).toEqual({
      title: 'Aux noirs de jouer',
      detail: 'le roi noir est en échec',
    });
  });

  it('adds where the other side has just taken a piece', () => {
    const { view } = playGame(['e2e4', 'd7d5', 'e4d5']);

    expect(getLocalStatus({ view, ending: null })).toEqual({
      title: 'Aux noirs de jouer',
      detail: 'les blancs viennent de prendre en d5',
    });
  });

  it('gives the result once the game is over', () => {
    const { view } = playGame(FOOLS_MATE);
    const ending = getLocalEnding(view);

    expect(getLocalStatus({ view, ending })).toEqual({ title: 'Les noirs gagnent', detail: null });
  });
});
