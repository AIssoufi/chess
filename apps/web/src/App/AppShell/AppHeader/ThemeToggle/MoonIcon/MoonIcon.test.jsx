import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MoonIcon } from './MoonIcon.jsx';

describe('MoonIcon', () => {
  it('draws a decorative 20 px stroke icon in the color of the text', () => {
    const { container } = render(<MoonIcon />);

    const icon = container.querySelector('svg');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('width')).toBe('20');
    expect(icon.getAttribute('height')).toBe('20');
    expect(icon.getAttribute('stroke')).toBe('currentColor');
    expect(icon.getAttribute('fill')).toBe('none');
  });

  it('draws the moon of the mockup', () => {
    const { container } = render(<MoonIcon />);

    expect(container.querySelector('path').getAttribute('d')).toBe(
      'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'
    );
  });
});
