import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StrokeIcon } from './StrokeIcon.jsx';

describe('StrokeIcon', () => {
  it('renders nothing without a path', () => {
    const { container } = render(<StrokeIcon />);

    expect(container.firstChild).toBeNull();
  });

  it.each([[''], [42]])('renders nothing for a path %j', (path) => {
    const { container } = render(<StrokeIcon path={path} />);

    expect(container.firstChild).toBeNull();
  });

  it('draws its path in the current color, hidden from screen readers, 18 px by default', () => {
    const { container } = render(<StrokeIcon path="M4 4h16" className="icon" />);

    const svg = container.querySelector('svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect([svg.getAttribute('width'), svg.getAttribute('height')]).toEqual(['18', '18']);
    expect(svg.getAttribute('stroke')).toBe('currentColor');
    expect(svg.getAttribute('class')).toBe('icon');
    expect(svg.querySelector('path').getAttribute('d')).toBe('M4 4h16');
  });

  it('takes another size', () => {
    const { container } = render(<StrokeIcon path="M4 4h16" size={20} />);

    expect(container.querySelector('svg').getAttribute('width')).toBe('20');
  });
});
