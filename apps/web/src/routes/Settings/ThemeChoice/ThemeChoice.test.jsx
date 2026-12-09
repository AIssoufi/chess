import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ThemeChoice } from './ThemeChoice.jsx';

/** The tiles of the group, in order. */
function getTiles() {
  return screen.getAllByRole('radio');
}

/** The names of the tiles that are on. */
function getCheckedNames() {
  return getTiles()
    .filter((tile) => tile.getAttribute('aria-checked') === 'true')
    .map((tile) => tile.textContent);
}

/** The names of the tiles that the Tab key reaches. */
function getTabbableNames() {
  return getTiles()
    .filter((tile) => tile.tabIndex === 0)
    .map((tile) => tile.textContent);
}

describe('ThemeChoice', () => {
  it('renders without props: three tiles off, the first one reached by Tab', () => {
    render(<ThemeChoice />);

    expect(getTiles().map((tile) => tile.textContent)).toEqual(['Sombre', 'Clair', 'Système']);
    expect(getCheckedNames()).toEqual([]);
    expect(getTabbableNames()).toEqual(['Sombre']);
  });

  it('is a radio group named « Thème », of Choice tiles of the design system', () => {
    render(<ThemeChoice value="dark" />);

    expect(screen.getByRole('radiogroup', { name: 'Thème' })).not.toBeNull();
    for (const tile of getTiles()) {
      expect([...tile.classList]).toEqual(['ec-choice', 'theme-choice__tile']);
      expect(tile.getAttribute('type')).toBe('button');
    }
  });

  it.each([
    ['dark', 'Sombre'],
    ['light', 'Clair'],
    ['system', 'Système'],
  ])('turns on the tile of %s, the only one reached by Tab', (value, name) => {
    render(<ThemeChoice value={value} />);

    expect(getCheckedNames()).toEqual([name]);
    expect(getTabbableNames()).toEqual([name]);
  });

  it.each(['sepia', '', null, 42])('turns on no tile for the value %j', (value) => {
    render(<ThemeChoice value={value} />);

    expect(getCheckedNames()).toEqual([]);
    expect(getTabbableNames()).toEqual(['Sombre']);
  });

  it('chooses the theme of a tile pressed', () => {
    const onChange = vi.fn();
    render(<ThemeChoice value="system" onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Clair' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('light');
  });

  it.each([
    ['system', 'ArrowRight', 'dark', 'Sombre'],
    ['dark', 'ArrowLeft', 'system', 'Système'],
    ['dark', 'ArrowDown', 'light', 'Clair'],
    ['light', 'ArrowUp', 'dark', 'Sombre'],
    ['dark', 'End', 'system', 'Système'],
    ['system', 'Home', 'dark', 'Sombre'],
  ])('from %s, %s chooses %s and moves the focus to it', (value, key, next, name) => {
    const onChange = vi.fn();
    render(<ThemeChoice value={value} onChange={onChange} />);
    const checked = getTiles().find((tile) => tile.tabIndex === 0);
    checked.focus();

    const isHandled = !fireEvent.keyDown(checked, { key });

    expect(isHandled).toBe(true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(next);
    expect(document.activeElement.textContent).toBe(name);
  });

  it('moves from the first tile when no tile is on', () => {
    const onChange = vi.fn();
    render(<ThemeChoice onChange={onChange} />);

    fireEvent.keyDown(getTiles()[0], { key: 'ArrowRight' });

    expect(onChange).toHaveBeenCalledExactlyOnceWith('light');
  });

  it.each(['Tab', 'Enter', ' ', 'a'])('leaves the key %j to the page', (key) => {
    const onChange = vi.fn();
    render(<ThemeChoice value="dark" onChange={onChange} />);

    const isLeft = fireEvent.keyDown(getTiles()[0], { key });

    expect(isLeft).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('takes a press and a key without a handler', () => {
    render(<ThemeChoice value="dark" />);

    expect(() => {
      fireEvent.click(getTiles()[1]);
      fireEvent.keyDown(getTiles()[0], { key: 'ArrowRight' });
    }).not.toThrow();
    expect(document.activeElement.textContent).toBe('Clair');
  });
});
