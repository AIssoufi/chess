import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GearIcon } from './GearIcon.jsx';

describe('GearIcon', () => {
  it('draws a decorative 20 px stroke icon in the color of the text', () => {
    const { container } = render(<GearIcon />);

    const icon = container.querySelector('svg');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('width')).toBe('20');
    expect(icon.getAttribute('height')).toBe('20');
    expect(icon.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(icon.getAttribute('fill')).toBe('none');
    expect(icon.getAttribute('stroke')).toBe('currentColor');
    expect(icon.getAttribute('stroke-width')).toBe('2');
  });

  it('draws the gear of the account menu in one path, its hub first', () => {
    const { container } = render(<GearIcon />);

    expect(container.querySelectorAll('path')).toHaveLength(1);
    expect(container.querySelector('path').getAttribute('d').startsWith('M12 15a3 3 0 1 0')).toBe(
      true
    );
  });
});
