import { useId, useRef } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus/useDialogFocus.js';
import { Sheet } from '../Sheet/Sheet.jsx';
import { PROMOTION_TEXTS } from './constants.js';
import { PromotionPieces } from './PromotionPieces/PromotionPieces.jsx';
import './PromotionChooser.css';

/**
 * @typedef {object} PromotionChooserProps
 * @property {'white' | 'black'} [color] The color of the pawn, which its new pieces take.
 * @property {boolean} [isSheet] Whether the choice slides up from the bottom of the window in a
 *   sheet, as on a phone, rather than over the board.
 * @property {(type: string) => void} [onChoose] Called with the type of the chosen piece, one of
 *   `PROMOTION_PIECE_TYPES`.
 * @property {() => void} [onCancel] Called when the player cancels the move: with Escape, a press
 *   beside the choice or, in a sheet, a press on its grip or a drag of it down.
 */

/**
 * Writes the hint of the choice for each way of playing (deviation #313), which the stylesheet
 * picks: the one of a mouse or a trackpad, and the one of a touch screen alone.
 *
 * @param {object} params
 * @param {string} params.touchHint The hint of a touch screen.
 * @param {string} [params.className] The class of the paragraph.
 * @returns {import('react').ReactNode} The hint.
 */
function renderHint({ touchHint, className = 'promotion-chooser__hint' }) {
  return (
    <p className={className}>
      <span className="promotion-chooser__hint-pointer">{PROMOTION_TEXTS.pointerHint}</span>
      <span className="promotion-chooser__hint-touch">{touchHint}</span>
    </p>
  );
}

/**
 * The choice of a phone, in the sheet of the "Mobile promotion" artboard: the four pieces share
 * its width under a brass line.
 *
 * @param {PromotionChooserProps} props
 */
function PromotionSheet({ color, onChoose, onCancel }) {
  return (
    <Sheet title={PROMOTION_TEXTS.title} isAccented onClose={onCancel}>
      <PromotionPieces color={color} isWide onChoose={onChoose} />
      {renderHint({
        touchHint: PROMOTION_TEXTS.sheetTouchHint,
        className: 'promotion-chooser__hint promotion-chooser__hint--sheet',
      })}
    </Sheet>
  );
}

/**
 * The choice over the board, as the "Modales de partie" artboard draws it: a dialog whose scrim
 * covers the board only. It renders inside the board.
 *
 * @param {PromotionChooserProps} props
 */
function PromotionOverlay({ color, onChoose, onCancel }) {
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
        <PromotionPieces color={color} onChoose={onChoose} />
        {renderHint({ touchHint: PROMOTION_TEXTS.touchHint })}
      </div>
    </div>
  );
}

/**
 * The choice of the new piece of a pawn that reaches its last rank: a modal dialog with the four
 * pieces in the pawn's color, over the board on a desktop, in a sheet on a phone. The queen takes
 * the focus first, Tab stays inside the choice, and Escape or a press beside it cancels the move.
 *
 * @param {PromotionChooserProps} props
 */
export function PromotionChooser({ color = 'white', isSheet = false, onChoose, onCancel }) {
  const Choice = isSheet ? PromotionSheet : PromotionOverlay;
  return <Choice color={color} onChoose={onChoose} onCancel={onCancel} />;
}
