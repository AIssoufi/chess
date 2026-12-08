import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SunIcon } from './SunIcon.jsx';

describe('SunIcon', () => {
  it('draws a decorative 20 px stroke icon in the color of the text', () => {
    const { container } = render(<SunIcon />);

    const icon = container.querySelector('svg');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('width')).toBe('20');
    expect(icon.getAttribute('height')).toBe('20');
    expect(icon.getAttribute('stroke')).toBe('currentColor');
    expect(icon.getAttribute('fill')).toBe('none');
  });

  it('draws the sun of the mockup: a disc and eight rays', () => {
    const { container } = render(<SunIcon />);

    expect(container.querySelector('circle').getAttribute('r')).toBe('4');
    expect(container.querySelector('path').getAttribute('d').match(/M/g)).toHaveLength(8);
  });
});
