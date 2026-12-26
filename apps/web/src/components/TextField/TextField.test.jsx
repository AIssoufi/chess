import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { BANNER_ICON_PATHS } from '../FormBanner/constants.js';
import { TextField } from './TextField.jsx';

describe('TextField', () => {
  it('renders an empty text input without props', () => {
    const { container } = render(<TextField />);

    const input = container.querySelector('input');
    expect(input.type).toBe('text');
    expect(input.value).toBe('');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.hasAttribute('aria-describedby')).toBe(false);
    expect(container.querySelector('.text-field__note')).toBeNull();
  });

  it('names its input with its label, and passes what a password manager reads', () => {
    render(
      <TextField
        label="Adresse e-mail"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="vous@exemple.fr"
        value="adam@exemple.fr"
        onChange={() => {}}
      />
    );

    const input = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect([input.type, input.name, input.autocomplete, input.placeholder, input.value]).toEqual([
      'email',
      'email',
      'email',
      'vous@exemple.fr',
      'adam@exemple.fr',
    ]);
  });

  it('gives each change of the text', () => {
    const onChange = vi.fn();
    render(<TextField label="Pseudo" value="" onChange={onChange} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Pseudo' }), {
      target: { value: 'Issoufi' },
    });

    expect(onChange).toHaveBeenCalledWith('Issoufi');
  });

  it('takes no change without a callback', () => {
    render(<TextField label="Pseudo" value="" />);

    expect(() =>
      fireEvent.change(screen.getByRole('textbox', { name: 'Pseudo' }), { target: { value: 'a' } })
    ).not.toThrow();
  });

  it('describes its input with its help', () => {
    render(<TextField label="Pseudo" help="3 à 20 lettres." />);

    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    expect(document.getElementById(input.getAttribute('aria-describedby')).textContent).toBe(
      '3 à 20 lettres.'
    );
    expect(input.className).toBe('ec-input text-field__input');
  });

  it('starts an error with the warning sign of the banners, hidden from screen readers', () => {
    render(<TextField label="Pseudo" error="Ce pseudo est déjà pris." />);

    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    const note = document.getElementById(input.getAttribute('aria-describedby'));
    const icon = note.firstElementChild.querySelector('svg');
    expect(note.firstElementChild.className).toBe('ec-help__icon');
    expect(note.lastElementChild.textContent).toBe('Ce pseudo est déjà pris.');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect([icon.getAttribute('width'), icon.getAttribute('height')]).toEqual(['14', '14']);
    expect(icon.querySelector('path').getAttribute('d')).toBe(BANNER_ICON_PATHS.error);
  });

  it.each([
    ['a help', { help: '3 à 20 lettres.' }],
    ['a help of an invalid input', { help: '3 à 20 lettres.', isInvalid: true }],
    ['a help in place of an empty error', { help: '3 à 20 lettres.', error: '' }],
  ])('draws no icon beside %s', (_case, props) => {
    const { container } = render(<TextField label="Pseudo" {...props} />);

    expect(container.querySelector('.text-field__note').textContent).toBe('3 à 20 lettres.');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('shows an error in place of the help, and marks the input as invalid', () => {
    render(<TextField label="Pseudo" help="3 à 20 lettres." error="Ce pseudo est déjà pris." />);

    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    const note = document.getElementById(input.getAttribute('aria-describedby'));
    expect(note.textContent).toBe('Ce pseudo est déjà pris.');
    expect(note.className).toBe('ec-help ec-help--error text-field__note');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toBe('ec-input ec-input--error text-field__input');
  });

  it('shows a refusal of the server as an alert, drawn as any error', () => {
    render(
      <TextField label="Pseudo" help="3 à 20 lettres." serverError="Ce pseudo est déjà pris." />
    );

    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    const alert = screen.getByRole('alert');
    expect(alert.id).toBe(input.getAttribute('aria-describedby'));
    expect(alert.textContent).toBe('Ce pseudo est déjà pris.');
    expect(alert.className).toBe('ec-help ec-help--error text-field__note');
    expect(alert.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('puts the same refusal back in place at the next answer only, without its input', () => {
    const props = { label: 'Pseudo', serverError: 'Ce pseudo est déjà pris.' };
    const { rerender } = render(<TextField {...props} answerId={1} />);
    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    const alert = screen.getByRole('alert');
    input.focus();

    rerender(<TextField {...props} value="Issoufi" onChange={() => {}} answerId={1} />);
    expect(screen.getByRole('alert')).toBe(alert);

    rerender(<TextField {...props} value="Issoufi" onChange={() => {}} answerId={2} />);
    expect(screen.getByRole('alert')).not.toBe(alert);
    expect(screen.getByRole('alert').textContent).toBe('Ce pseudo est déjà pris.');
    expect(screen.getByRole('textbox', { name: 'Pseudo' })).toBe(input);
    expect(document.activeElement).toBe(input);
  });

  it.each([
    ['an error found before sending', { error: 'Écrivez un pseudo.' }],
    [
      'an error found before sending, over a refusal',
      { error: 'Écrivez un pseudo.', serverError: 'Ce pseudo est déjà pris.', answerId: 1 },
    ],
  ])('shows %s, without an alert', (_case, props) => {
    render(<TextField label="Pseudo" {...props} />);

    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    expect(document.getElementById(input.getAttribute('aria-describedby')).textContent).toBe(
      'Écrivez un pseudo.'
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('marks the input as invalid without a message of its own', () => {
    render(<TextField label="Adresse e-mail" isInvalid />);

    const input = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it.each([
    [{ error: '' }],
    [{ error: null }],
    [{ error: 42 }],
    [{ serverError: '' }],
    [{ serverError: null, answerId: 1 }],
    [{ serverError: 42 }],
  ])('ignores the error of %j, that is no text', (props) => {
    render(<TextField label="Pseudo" help="Aide." {...props} />);

    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(document.getElementById(input.getAttribute('aria-describedby')).textContent).toBe(
      'Aide.'
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a control on the line of its label, and gives its input to a ref', () => {
    const inputRef = createRef();
    render(
      <TextField
        label="Mot de passe"
        type="password"
        labelAction={<button type="button">Mot de passe oublié</button>}
        inputRef={inputRef}
      />
    );

    expect(screen.getByRole('button', { name: 'Mot de passe oublié' })).not.toBeNull();
    expect(inputRef.current.type).toBe('password');
  });
});
