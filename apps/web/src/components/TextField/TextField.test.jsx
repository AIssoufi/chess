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

  it('marks the input as invalid without a message of its own', () => {
    render(<TextField label="Adresse e-mail" isInvalid />);

    const input = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it.each([[''], [null], [42]])('ignores an error %j that is no text', (error) => {
    render(<TextField label="Pseudo" help="Aide." error={error} />);

    const input = screen.getByRole('textbox', { name: 'Pseudo' });
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(document.getElementById(input.getAttribute('aria-describedby')).textContent).toBe(
      'Aide.'
    );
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
