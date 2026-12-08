/**
 * @typedef {object} PlaceholderScreenProps
 * @property {string} [title] The name of the screen, shown as the only heading of the page.
 * @property {import('react').ReactNode} [children] What the screen shows under its heading.
 */

/**
 * Stands in for a screen of the mockup until its own ticket builds it: the main landmark of the
 * page, headed by the name of the screen. Without props, it renders an empty heading.
 *
 * @param {PlaceholderScreenProps} props
 */
export function PlaceholderScreen({ title = '', children = null }) {
  return (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  );
}
