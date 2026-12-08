import './VisuallyHidden.css';

/**
 * @typedef {object} VisuallyHiddenProps
 * @property {import('react').ReactNode} [children] The text that screen readers read.
 * @property {import('react').AriaRole} [role] The role of the text, such as `status` for a live
 *   region that announces what changes.
 * @property {import('react').ElementType} [as] The element that holds the text, such as `h1` for
 *   the heading of a screen that shows none.
 */

/**
 * A text that screen readers read but the screen does not show, such as the announcement of each
 * move or the names of the pieces a player took. Without children, it renders an empty span.
 *
 * @param {VisuallyHiddenProps} props
 */
export function VisuallyHidden({ children = null, role, as: Element = 'span' }) {
  return (
    <Element className="visually-hidden" role={role}>
      {children}
    </Element>
  );
}
