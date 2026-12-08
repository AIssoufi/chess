import { useId } from 'react';
import { FLIP_EACH_TURN_TEXTS } from './constants.js';
import './FlipEachTurnOption.css';

/**
 * @typedef {object} FlipEachTurnOptionProps
 * @property {boolean} [isOn] Whether the board turns to the side to play at each move.
 * @property {() => void} [onChange] Called by the switch that turns it on or off.
 */

/**
 * The option of a game on one screen, as the "Partie locale" artboard draws it: « Retourner le
 * plateau à chaque tour », with its hint, and the switch that turns it on or off.
 *
 * @param {FlipEachTurnOptionProps} props
 */
export function FlipEachTurnOption({ isOn = false, onChange }) {
  const labelId = useId();
  return (
    <div className="flip-each-turn">
      <div className="flip-each-turn__text">
        <span id={labelId} className="flip-each-turn__label">
          {FLIP_EACH_TURN_TEXTS.label}
        </span>
        <span className="flip-each-turn__hint">{FLIP_EACH_TURN_TEXTS.hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        className="ec-switch flip-each-turn__switch"
        aria-checked={isOn}
        aria-labelledby={labelId}
        onClick={() => onChange?.()}
      />
    </div>
  );
}
