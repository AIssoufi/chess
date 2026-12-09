import { useEffect, useId, useRef } from 'react';
import { GAME_END_TEXTS } from './constants.js';
import './GameEndCard.css';

/**
 * @typedef {object} GameEndCardProps
 * @property {string} [caption] What the game was, such as `Partie locale · Sans limite`.
 * @property {string} [title] The result, such as `Les noirs gagnent`.
 * @property {string} [subtitle] How the game ended, such as `Échec et mat en 27 coups.`.
 * @property {boolean} [isWin] Whether the card celebrates a win, with a brass title.
 * @property {boolean} [focusesReplay] Whether « Rejouer » takes the focus as the card appears,
 *   when the players ended the game from a button that the card takes the place of.
 * @property {() => void} [onReplay] Called by « Rejouer », which starts a new game.
 * @property {() => void} [onReview] Called by « Revoir », which opens the review of the game on
 *   its last move.
 */

/**
 * The card of a finished game, as the "Fins de partie" artboard draws the end of a local game:
 * what the game was, the result in the result style, how it ended, then « Rejouer » and
 * « Revoir ». It bounces in, or fades in under reduced motion, and does not know the mode of the
 * game. « Rejouer » takes the focus when asked to, such as after a draw that the players declared.
 *
 * @param {GameEndCardProps} props
 */
export function GameEndCard({
  caption = '',
  title = '',
  subtitle = '',
  isWin = false,
  focusesReplay = false,
  onReplay,
  onReview,
}) {
  const titleId = useId();
  const replayRef = useRef(null);
  useEffect(() => {
    if (focusesReplay) replayRef.current?.focus();
  }, [focusesReplay]);

  const titleClassName = isWin
    ? 'game-end-card__title game-end-card__title--win'
    : 'game-end-card__title';
  return (
    <section className="ec-card game-end-card" aria-labelledby={titleId}>
      <p className="game-end-card__caption">{caption}</p>
      <h2 id={titleId} className={titleClassName}>
        {title}
      </h2>
      <p className="game-end-card__subtitle">{subtitle}</p>
      <div className="game-end-card__actions">
        <button
          type="button"
          className="ec-btn ec-btn--primary"
          ref={replayRef}
          onClick={() => onReplay?.()}
        >
          {GAME_END_TEXTS.replay}
        </button>
        <button type="button" className="ec-btn ec-btn--secondary" onClick={() => onReview?.()}>
          {GAME_END_TEXTS.review}
        </button>
      </div>
    </section>
  );
}
