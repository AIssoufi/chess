/** The forms that a piece of a paragraph takes once read by `readTextPart`. */
export const TEXT_PART_KINDS = Object.freeze({
  /** Plain text. */
  text: 'text',
  /** A link to a screen of the app, which the router follows. */
  route: 'route',
  /** A link outside the app, such as a `mailto:` one. */
  external: 'external',
});
