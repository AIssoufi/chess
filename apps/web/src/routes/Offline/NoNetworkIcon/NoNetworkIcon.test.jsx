import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEFAULT_ICON_SIZE_PX } from './constants.js';
import { NoNetworkIcon } from './NoNetworkIcon.jsx';

/**
 * Renders the icon and gives its SVG element.
 *
 * @param {import('./NoNetworkIcon.jsx').NoNetworkIconProps} [props] Its props.
 * @returns {SVGSVGElement} The icon.
 */
function renderIcon(props) {
  const { container } = render(<NoNetworkIcon {...props} />);
  return container.querySelector('svg');
}

describe('NoNetworkIcon', () => {
  it('draws a decoration hidden from assistive technologies, at the default size', () => {
    const icon = renderIcon();

    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('width')).toBe(String(DEFAULT_ICON_SIZE_PX));
    expect(icon.getAttribute('height')).toBe(String(DEFAULT_ICON_SIZE_PX));
    expect(icon.getAttribute('class')).toBe('no-network-icon');
    expect(icon.querySelector('path')).not.toBeNull();
  });

  it('takes the size and the classes it is given', () => {
    const icon = renderIcon({ size: 34, className: 'offline__tile-icon' });

    expect(icon.getAttribute('width')).toBe('34');
    expect(icon.getAttribute('height')).toBe('34');
    expect(icon.getAttribute('class')).toBe('no-network-icon offline__tile-icon');
  });

  it.each([
    ['null', null],
    ['a number', 7],
  ])('adds no class for a className that is %s', (_, className) => {
    const icon = renderIcon({ className });

    expect(icon.getAttribute('class')).toBe('no-network-icon');
  });

  it.each([
    ['zero', 0],
    ['a negative number', -22],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['a string', '22'],
    ['null', null],
  ])('keeps the default size for %s', (_, size) => {
    const icon = renderIcon({ size });

    expect(icon.getAttribute('width')).toBe(String(DEFAULT_ICON_SIZE_PX));
  });
});
