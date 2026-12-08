import './PlaceholderScreen.css';

/**
 * @typedef {object} PlaceholderScreenProps
 * @property {string} [title] The name of the screen, shown as the only heading of the page.
 * @property {import('react').ReactNode} [children] What the screen shows under its heading.
 */

/**
 * Stands in for a screen of the mockup until its own ticket builds it: the main landmark of the
 * page, headed by the name of the screen in the page title style of the design system, with the
 * padding of a page. Without props, it renders an empty heading.
 *
 * @param {PlaceholderScreenProps} props
 */
export function PlaceholderScreen({ title = '', children = null }) {
  return (
    <main className="placeholder-screen">
      <h1 className="placeholder-screen__title">{title}</h1>
      {children}
    </main>
  );
}
