import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal.jsx';

/** The texts of the modal of the tests, the declared draw of a local game. */
const DRAW = Object.freeze({
  title: 'Déclarer la partie nulle ?',
  text: 'La partie s’arrête sur une nulle.',
  cancel: 'Annuler',
  confirm: 'Déclarer nulle',
});

/** Renders the modal of the draw, with spies for its two buttons. */
function renderModal(props = {}) {
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  render(
    <Modal
      title={DRAW.title}
      cancelText={DRAW.cancel}
      confirmText={DRAW.confirm}
      onCancel={onCancel}
      onConfirm={onConfirm}
      {...props}
    >
      {DRAW.text}
    </Modal>
  );
  return { onCancel, onConfirm, dialog: screen.getByRole('dialog', { name: DRAW.title }) };
}

/** A page with a button that opens the modal, which either button closes. */
function Page({ isSheet = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Nulle
      </button>
      {isOpen && (
        <Modal
          title={DRAW.title}
          cancelText={DRAW.cancel}
          confirmText={DRAW.confirm}
          isSheet={isSheet}
          onCancel={close}
          onConfirm={close}
        >
          {DRAW.text}
        </Modal>
      )}
    </>
  );
}

/** Opens the modal of the page from its button, which takes the focus first. */
function openModal() {
  const opener = screen.getByRole('button', { name: 'Nulle' });
  opener.focus();
  fireEvent.click(opener);
  return { opener, dialog: screen.getByRole('dialog', { name: DRAW.title }) };
}

describe('Modal', () => {
  it('asks its question in a modal dialog described by its consequence, cancel first', () => {
    const { dialog } = renderModal();

    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(within(dialog).getByRole('heading', { level: 2 }).textContent).toBe(DRAW.title);
    const describedBy = dialog.getAttribute('aria-describedby');
    expect(document.getElementById(describedBy).textContent).toBe(DRAW.text);
    const buttons = within(dialog).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual([DRAW.cancel, DRAW.confirm]);
    expect(buttons[0].className).toContain('ec-btn--secondary');
    expect(buttons[1].className).toContain('ec-btn--primary');
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('says a destructive action in coral, such as a resignation', () => {
    const { dialog } = renderModal({ isDestructive: true });

    const [cancel, confirm] = within(dialog).getAllByRole('button');
    expect(confirm.className).toBe('ec-btn ec-btn--solid-danger');
    expect(cancel.className).toContain('ec-btn--secondary');
    expect(document.activeElement).toBe(cancel);
  });

  it('covers the whole window by default', () => {
    renderModal();

    expect(document.querySelector('.modal').classList.contains('modal--over-board')).toBe(false);
  });

  it('covers its board alone for a game modal', () => {
    renderModal({ isOverBoard: true });

    expect(document.querySelector('.modal').classList.contains('modal--over-board')).toBe(true);
  });

  it('acts with its action button', () => {
    const { dialog, onCancel, onConfirm } = renderModal();

    fireEvent.click(within(dialog).getByRole('button', { name: DRAW.confirm }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels with its cancel button, Escape and a click on the scrim, not inside', () => {
    const { dialog, onCancel, onConfirm } = renderModal();

    fireEvent.click(within(dialog).getByRole('button', { name: DRAW.cancel }));
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(dialog);
    fireEvent.click(within(dialog).getByText(DRAW.text));
    expect(onCancel).toHaveBeenCalledTimes(2);

    fireEvent.click(document.querySelector('.modal'));

    expect(onCancel).toHaveBeenCalledTimes(3);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps Tab and Shift+Tab inside the window', () => {
    const { dialog } = renderModal();
    const [cancel, confirm] = within(dialog).getAllByRole('button');

    fireEvent.keyDown(cancel, { key: 'Tab' });
    expect(document.activeElement).toBe(confirm);
    fireEvent.keyDown(confirm, { key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(confirm);
  });

  it('gives the focus back to the button that opened it, once cancelled or confirmed', () => {
    render(<Page />);

    const { opener, dialog } = openModal();
    fireEvent.click(within(dialog).getByRole('button', { name: DRAW.confirm }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);

    openModal();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  describe('in a sheet', () => {
    it('stacks the action over the cancel button, which takes the focus', () => {
      const { dialog } = renderModal({ isSheet: true });

      expect(dialog.classList.contains('sheet__panel')).toBe(true);
      expect(within(dialog).getByRole('heading', { level: 2 }).textContent).toBe(DRAW.title);
      const describedBy = dialog.getAttribute('aria-describedby');
      expect(document.getElementById(describedBy).textContent).toBe(DRAW.text);
      const [grip, confirm, cancel] = within(dialog).getAllByRole('button');
      expect(grip.getAttribute('aria-label')).toBe('Fermer');
      expect(confirm.textContent).toBe(DRAW.confirm);
      expect(confirm.className).toContain('ec-btn--lg');
      expect(cancel.textContent).toBe(DRAW.cancel);
      expect(document.activeElement).toBe(cancel);
    });

    it('says a destructive action in coral, over the cancel button that takes the focus', () => {
      const { dialog } = renderModal({ isSheet: true, isDestructive: true });

      const [, confirm, cancel] = within(dialog).getAllByRole('button');
      expect(confirm.className).toBe('ec-btn ec-btn--solid-danger ec-btn--lg');
      expect(document.activeElement).toBe(cancel);
    });

    it('acts with its action button, and cancels with its cancel button, Escape and its grip', () => {
      const { dialog, onCancel, onConfirm } = renderModal({ isSheet: true, isOverBoard: true });

      fireEvent.click(within(dialog).getByRole('button', { name: DRAW.confirm }));
      fireEvent.click(within(dialog).getByRole('button', { name: DRAW.cancel }));
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }));

      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledTimes(3);
      expect(document.querySelector('.modal')).toBeNull();
    });

    it('gives the focus back to the button that opened it', () => {
      render(<Page isSheet />);

      const { opener, dialog } = openModal();
      fireEvent.click(within(dialog).getByRole('button', { name: DRAW.cancel }));

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(opener);
    });
  });

  it.each([
    ['a window', false],
    ['a sheet', true],
  ])(
    'renders as %s without props, and lets its buttons and Escape do nothing',
    (_case, isSheet) => {
      render(<Modal isSheet={isSheet} />);

      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByRole('heading', { level: 2 }).textContent).toBe('');
      expect(() => {
        for (const button of within(dialog).getAllByRole('button')) fireEvent.click(button);
        fireEvent.keyDown(document, { key: 'Escape' });
      }).not.toThrow();
      expect(screen.getByRole('dialog')).toBeDefined();
    }
  );
});
