import { useId } from 'react';
import './SwitchRow.css';

/**
 * @typedef {object} SwitchRowProps
 * @property {string} [label] The name of the setting, which also names its switch.
 * @property {string} [hint] The line under the name, which describes the switch; none without it.
 * @property {boolean} [isChecked] Whether the setting is on.
 * @property {boolean} [isDisabled] Whether the switch cannot change, as when the device already
 *   decides.
 * @property {(isChecked: boolean) => void} [onChange] Called with the new state of the switch when
 *   it is pressed.
 */

/**
 * One row of the settings screen: the name of a setting and its hint on the left, and the Switch
 * of the design system on the right, named by the setting and described by its hint. A press
 * calls `onChange` with the other state; the row keeps no state of its own.
 *
 * @param {SwitchRowProps} props
 */
export function SwitchRow({
  label = '',
  hint = '',
  isChecked = false,
  isDisabled = false,
  onChange,
}) {
  const labelId = useId();
  const hintId = useId();
  const hasHint = typeof hint === 'string' && hint !== '';
  return (
    <div className="switch-row">
      <div className="switch-row__text">
        <span id={labelId} className="switch-row__label">
          {label}
        </span>
        {hasHint && (
          <span id={hintId} className="switch-row__hint">
            {hint}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        className="ec-switch switch-row__switch"
        aria-checked={isChecked}
        aria-labelledby={labelId}
        aria-describedby={hasHint ? hintId : undefined}
        disabled={isDisabled}
        onClick={() => onChange?.(!isChecked)}
      />
    </div>
  );
}
