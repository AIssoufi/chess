import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LogoMark } from './LogoMark.jsx';

describe('LogoMark', () => {
  it('renders without props, hidden from screen readers', () => {
    const { container } = render(<LogoMark />);

    const mark = container.firstElementChild;
    expect(mark.className).toBe('logo-mark');
    expect(mark.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws the squares in ivory, sage, sage and brass, in reading order', () => {
    const { container } = render(<LogoMark />);

    expect([...container.firstElementChild.children].map((square) => square.className)).toEqual([
      'logo-mark__square logo-mark__square--ivory',
      'logo-mark__square logo-mark__square--sage',
      'logo-mark__square logo-mark__square--sage',
      'logo-mark__square logo-mark__square--brass',
    ]);
  });

  it('holds no text, which screen readers would read', () => {
    const { container } = render(<LogoMark />);

    expect(container.textContent).toBe('');
  });
});
