import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FlipEachTurnOption } from './FlipEachTurnOption.jsx';

describe('FlipEachTurnOption', () => {
  it('offers to turn the board at each move, as a switch that is off without props', () => {
    render(<FlipEachTurnOption />);

    const option = screen.getByRole('switch', { name: 'Retourner le plateau à chaque tour' });
    expect(option.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText('Pratique face à face')).toBeDefined();
    expect(() => fireEvent.click(option)).not.toThrow();
  });

  it('shows the option on, and calls onChange when pressed', () => {
    const onChange = vi.fn();
    render(<FlipEachTurnOption isOn onChange={onChange} />);

    const option = screen.getByRole('switch');
    expect(option.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(option);

    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
