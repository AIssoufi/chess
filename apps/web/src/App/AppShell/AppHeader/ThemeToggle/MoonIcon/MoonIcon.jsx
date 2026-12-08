import { ICON_SIZE_PX, ICON_STROKE_WIDTH, ICON_VIEW_BOX } from '../../constants.js';

/**
 * The moon of the theme control, which it shows while the dark theme is on, as the « En-tête »
 * artboard draws it. Decorative: the button around it carries the label.
 */
export function MoonIcon() {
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
      strokeLinejoin="round"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}
