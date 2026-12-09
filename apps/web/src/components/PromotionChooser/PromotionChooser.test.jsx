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
    expect(dialog.querySelectorAll('.promotion-pieces__glyph--black')).toHaveLength(4);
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

    expect(document.querySelectorAll('.promotion-pieces__glyph--white')).toHaveLength(4);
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

  describe('in a sheet', () => {
    it('offers the four pieces across the sheet, under a brass line, the queen focused first', () => {
      render(<PromotionChooser color="black" isSheet />);

      const sheet = screen.getByRole('dialog', { name: 'Promouvoir le pion en' });
      expect(sheet.classList.contains('sheet__panel--accented')).toBe(true);
      expect(within(sheet).getByRole('heading', { level: 2 }).textContent).toBe(
        'Promouvoir le pion en'
      );
      expect(document.activeElement).toBe(within(sheet).getByRole('button', { name: 'Dame' }));
      expect(sheet.querySelector('.promotion-pieces--wide')).not.toBeNull();
      expect(sheet.querySelectorAll('.promotion-pieces__glyph--black')).toHaveLength(4);
      expect(document.querySelector('.promotion-chooser')).toBeNull();
    });

    it('writes the hint of a drag for a touch screen, and that of Escape for a mouse', () => {
      render(<PromotionChooser isSheet />);

      const hint = document.querySelector('.promotion-chooser__hint--sheet');
      expect([...hint.children].map((node) => [node.className, node.textContent])).toEqual([
        ['promotion-chooser__hint-pointer', 'Échap annule le coup · Dame présélectionnée'],
        ['promotion-chooser__hint-touch', 'Glisser la feuille vers le bas annule le coup.'],
      ]);
    });

    it('calls onChoose with the piece chosen', () => {
      const onChoose = vi.fn();
      render(<PromotionChooser isSheet onChoose={onChoose} />);

      fireEvent.click(screen.getByRole('button', { name: 'Tour' }));

      expect(onChoose).toHaveBeenCalledWith('rook');
    });

    it('cancels with Escape, the scrim and the grip of the sheet', () => {
      const onCancel = vi.fn();
      render(<PromotionChooser isSheet onCancel={onCancel} />);

      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(document.querySelector('.sheet'));
      fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

      expect(onCancel).toHaveBeenCalledTimes(3);
    });

    it('lets each action happen without callbacks', () => {
      render(<PromotionChooser isSheet />);

      expect(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Fou' }));
        fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
      }).not.toThrow();
    });
  });
});
