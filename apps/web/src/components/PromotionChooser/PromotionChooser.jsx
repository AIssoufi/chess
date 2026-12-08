import { PROMOTION_PIECE_TYPES } from '@chess/rules';
import { useId, useRef } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus/useDialogFocus.js';
import { toPieceGlyph } from '../../utils/pieces.js';
import { PROMOTION_LABELS, PROMOTION_TEXTS } from './constants.js';
import './PromotionChooser.css';

/**
 * @typedef {object} PromotionChooserProps
 * @property {'white' | 'black'} [color] The color of the pawn, which its new pieces take.
 * @property {(type: string) => void} [onChoose] Called with the type of the chosen piece, one of
 *   `PROMOTION_PIECE_TYPES`.
 * @property {() => void} [onCancel] Called when the player cancels the move, with Escape or a
 *   click beside the choice.
 */

/**
 * The choice of the new piece of a pawn that reaches its last rank, as the "Modales de partie"
 * artboard draws it: a dialog over the board, whose scrim covers the board only, with the four
 * pieces in the pawn's color. The queen takes the focus first, Tab stays inside the choice, and
 * Escape or a click on the scrim cancels the move. It renders inside the board.
 *
 * @param {PromotionChooserProps} props
 */
export function PromotionChooser({ color = 'white', onChoose, onCancel }) {
  const titleId = useId();
  const choiceRef = useRef(null);
  const handleKeyDown = useDialogFocus({ dialogRef: choiceRef, onCancel });

  /** @param {import('react').MouseEvent} event */
  const handleScrimClick = (event) => {
    const isOnScrim = event.target === event.currentTarget;
    if (isOnScrim) onCancel?.();
  };

  return (
    // The scrim only catches the click beside the choice; Escape cancels from the keyboard.
    <div className="promotion-chooser" onClick={handleScrimClick}>
      <div
        className="promotion-chooser__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={choiceRef}
        onKeyDown={handleKeyDown}
      >
        <p id={titleId} className="promotion-chooser__title">
          {PROMOTION_TEXTS.title}
        </p>
        <div className="promotion-chooser__pieces">
          {PROMOTION_PIECE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              className="promotion-chooser__piece"
              aria-label={PROMOTION_LABELS[type]}
              onClick={() => onChoose?.(type)}
            >
              <span
                className={`promotion-chooser__glyph promotion-chooser__glyph--${color}`}
                aria-hidden="true"
              >
                {toPieceGlyph(type)}
              </span>
            </button>
          ))}
        </div>
        <p className="promotion-chooser__hint">
          <span className="promotion-chooser__hint-pointer">{PROMOTION_TEXTS.pointerHint}</span>
          <span className="promotion-chooser__hint-touch">{PROMOTION_TEXTS.touchHint}</span>
        </p>
      </div>
    </div>
  );
}
