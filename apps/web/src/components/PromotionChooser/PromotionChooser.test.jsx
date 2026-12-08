import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PromotionChooser } from './PromotionChooser.jsx';

describe('PromotionChooser', () => {
  it('offers the four pieces in the color of the pawn, the queen focused first', () => {
    render(<PromotionChooser color="black" />);

    const dialog = screen.getByRole('dialog', { name: 'Promouvoir le pion en' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const buttons = within(dialog).getAllByRole('button');
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Dame',
      'Tour',
      'Fou',
      'Cavalier',
    ]);
    expect(document.activeElement).toBe(buttons[0]);
    expect(dialog.querySelectorAll('.promotion-chooser__glyph--black')).toHaveLength(4);
    expect(within(dialog).getByText('Échap annule le coup · Dame présélectionnée')).toBeDefined();
  });

  it('writes a hint for a mouse and one for a touch screen, which the stylesheet picks', () => {
    render(<PromotionChooser />);

    const hint = document.querySelector('.promotion-chooser__hint');
    expect([...hint.children].map((node) => [node.className, node.textContent])).toEqual([
      ['promotion-chooser__hint-pointer', 'Échap annule le coup · Dame présélectionnée'],
      ['promotion-chooser__hint-touch', 'Touchez à côté pour annuler · Dame présélectionnée'],
    ]);
  });

  it('takes the color of white without props, and lets each action happen without callbacks', () => {
    render(<PromotionChooser />);

    expect(document.querySelectorAll('.promotion-chooser__glyph--white')).toHaveLength(4);
    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Fou' }));
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(document.querySelector('.promotion-chooser'));
    }).not.toThrow();
  });

  it('calls onChoose with the type of the piece chosen', () => {
    const onChoose = vi.fn();
    render(<PromotionChooser onChoose={onChoose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cavalier' }));

    expect(onChoose).toHaveBeenCalledWith('knight');
  });

  it('cancels with Escape, wherever the focus is', () => {
    const onCancel = vi.fn();
    render(<PromotionChooser onCancel={onCancel} />);
    document.activeElement.blur();

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('leaves the other keys alone, and stops listening once closed', () => {
    const onCancel = vi.fn();
    const { unmount } = render(<PromotionChooser onCancel={onCancel} />);

    fireEvent.keyDown(document, { key: 'Enter' });
    unmount();
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels with a click on the scrim, not inside the choice', () => {
    const onCancel = vi.fn();
    render(<PromotionChooser onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('dialog'));
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.click(document.querySelector('.promotion-chooser'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('keeps Tab and Shift+Tab inside the choice', () => {
    render(<PromotionChooser />);
    const [queen, rook, , knight] = screen.getAllByRole('button');

    fireEvent.keyDown(queen, { key: 'Tab' });
    expect(document.activeElement).toBe(rook);

    fireEvent.keyDown(rook, { key: 'Tab', shiftKey: true });
    fireEvent.keyDown(queen, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(knight);

    fireEvent.keyDown(knight, { key: 'Tab' });
    expect(document.activeElement).toBe(queen);
  });

  it('leaves the arrows to the page inside the choice', () => {
    render(<PromotionChooser />);

    const isNotCancelled = fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });

    expect(isNotCancelled).toBe(true);
  });
});
