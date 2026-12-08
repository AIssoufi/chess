import { ICON_SIZE_PX, ICON_STROKE_WIDTH, ICON_VIEW_BOX } from '../../constants.js';

/**
 * The sun of the theme control, which it shows while the light theme is on, as the « En-tête »
 * artboard draws it. Decorative: the button around it carries the label.
 */
export function SunIcon() {
  return (
    <svg
      aria-hidden="true"
      width={ICON_SIZE_PX}
      height={ICON_SIZE_PX}
      viewBox={ICON_VIEW_BOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={ICON_STROKE_WIDTH}
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}
