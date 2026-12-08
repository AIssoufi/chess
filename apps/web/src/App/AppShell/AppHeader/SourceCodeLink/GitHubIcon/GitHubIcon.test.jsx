import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GitHubIcon } from './GitHubIcon.jsx';

describe('GitHubIcon', () => {
  it('draws a decorative 20 px icon filled in the color of the text', () => {
    const { container } = render(<GitHubIcon />);

    const icon = container.querySelector('svg');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('width')).toBe('20');
    expect(icon.getAttribute('height')).toBe('20');
    expect(icon.getAttribute('fill')).toBe('currentColor');
    expect(icon.getAttribute('stroke')).toBeNull();
  });

  it('draws the mark of GitHub in one path', () => {
    const { container } = render(<GitHubIcon />);

    expect(container.querySelectorAll('path')).toHaveLength(1);
    expect(container.querySelector('path').getAttribute('d').startsWith('M12 .3a12 12')).toBe(true);
  });
});
