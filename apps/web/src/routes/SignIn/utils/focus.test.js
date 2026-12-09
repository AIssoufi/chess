import { describe, expect, it } from 'vitest';
import { focusFirstError } from './focus.js';

/**
 * Puts inputs in the page, each in a ref.
 *
 * @param {string[]} names The names of the inputs.
 * @returns {Record<string, { current: HTMLInputElement }>} The ref of each input.
 */
function createInputRefs(names) {
  return Object.fromEntries(
    names.map((name) => {
      const input = document.createElement('input');
      input.name = name;
      document.body.append(input);
      return [name, { current: input }];
    })
  );
}

describe('focusFirstError', () => {
  it('moves the focus to the first field with a mistake, in the order of the form', () => {
    const refs = createInputRefs(['pseudo', 'email', 'password']);

    const hasMoved = focusFirstError({
      errors: { pseudo: null, email: 'Indiquez votre adresse e-mail.', password: 'Trop court.' },
      refs,
    });

    expect(hasMoved).toBe(true);
    expect(document.activeElement).toBe(refs.email.current);
  });

  it('moves the focus nowhere without a mistake', () => {
    const refs = createInputRefs(['email']);
    refs.email.current.blur();

    expect(focusFirstError({ errors: { email: null }, refs })).toBe(false);
    expect(document.activeElement).not.toBe(refs.email.current);
  });

  it('moves the focus nowhere when the field of the mistake has no input', () => {
    expect(
      focusFirstError({ errors: { email: 'Erreur.' }, refs: { email: { current: null } } })
    ).toBe(false);
    expect(focusFirstError({ errors: { email: 'Erreur.' }, refs: {} })).toBe(false);
    expect(focusFirstError({ errors: { email: 'Erreur.' } })).toBe(false);
    expect(focusFirstError({ errors: null, refs: {} })).toBe(false);
  });
});
