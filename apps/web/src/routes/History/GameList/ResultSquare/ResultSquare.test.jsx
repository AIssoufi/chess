import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ResultSquare } from './ResultSquare.jsx';

describe('ResultSquare', () => {
  it.each([
    ['win', 'Victoire', 'V'],
    ['loss', 'Défaite', 'D'],
    ['draw', 'Nulle', 'N'],
  ])('shows the letter of a %s, and reads « %s »', (result, label, letter) => {
    const { container } = render(<ResultSquare result={result} label={label} />);

    const square = container.firstElementChild;
    expect(square.classList.contains(`result-square--${result}`)).toBe(true);
    expect(square.querySelector('[aria-hidden="true"]').textContent).toBe(letter);
    expect(screen.getByText(label)).toBeDefined();
  });

  it.each([
    ['whiteWins', 'Blancs gagnent', 'white'],
    ['blackWins', 'Noirs gagnent', 'black'],
  ])('shows the king of the side for %s, which the row names', (result, label, color) => {
    const { container } = render(<ResultSquare result={result} label={label} />);

    expect(container.querySelector(`.result-square__king--${color}`)).not.toBeNull();
    expect(container.firstElementChild.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByText(label)).toBeNull();
  });
});
