/** The key that closes a dialog, wherever the focus is. */
export const CANCEL_KEY = 'Escape';

/** The key that moves the focus between the controls of a dialog, which keeps it inside. */
export const FOCUS_KEY = 'Tab';

/**
 * The elements of a dialog that the Tab key reaches, in the order of the page: not the controls
 * that a `tabindex` of -1 takes out of it, such as the moves of a list but the one it shows.
 */
export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
]
  .map((selector) => `${selector}:not([tabindex="-1"])`)
  .join(', ');
