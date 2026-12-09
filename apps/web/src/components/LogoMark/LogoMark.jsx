import { MARK_SQUARES } from './constants.js';
import './LogoMark.css';

/**
 * The 2 × 2 mark of the logo of the design system, drawn with the colors of the tokens so that it
 * reads in both themes (docs/design/assets/README.md), and hidden from screen readers: the link
 * around it carries the name. It is 32 px wide; a parent sets another side with the custom
 * property `--logo-mark-size`, such as the header of a phone.
 */
export function LogoMark() {
  return (
    <span className="logo-mark" aria-hidden="true">
      {MARK_SQUARES.map((square, index) => (
        <span key={index} className={`logo-mark__square logo-mark__square--${square}`} />
      ))}
    </span>
  );
}
