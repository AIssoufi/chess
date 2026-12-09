import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GAME_ICON_PATHS } from './constants.js';
import { GameIcon } from './GameIcon.jsx';

describe('GameIcon', () => {
  it.each(Object.entries(GAME_ICON_PATHS))(
    'draws the icon %s, hidden from screen readers',
    (name, path) => {
      const { container } = render(<GameIcon name={name} size={22} />);

      const icon = container.querySelector('svg');
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(icon.getAttribute('width')).toBe('22');
      expect(icon.getAttribute('height')).toBe('22');
      expect(icon.querySelector('path').getAttribute('d')).toBe(path);
    }
  );

  it('draws 20 px without a size', () => {
    const { container } = render(<GameIcon name="flip" />);

    expect(container.querySelector('svg').getAttribute('width')).toBe('20');
  });

  it.each([undefined, '', 'resign', 'toString', '__proto__'])(
    'draws nothing for the name %j',
    (name) => {
      const { container } = render(<GameIcon name={name} />);

      expect(container.innerHTML).toBe('');
    }
  );
});
