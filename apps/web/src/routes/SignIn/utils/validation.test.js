import { describe, expect, it } from 'vitest';
import {
  hasErrors,
  normalizePseudo,
  validateConfirmation,
  validateCurrentPassword,
  validateEmail,
  validateNewPassword,
  validatePseudo,
} from './validation.js';

/** The message of a pseudo that breaks the rule. */
const PSEUDO_RULE = 'De 3 à 20 caractères\u00a0: lettres, chiffres, _ ou -, sans espace.';

/** The message of a password that breaks the rule. */
const PASSWORD_RULE = '10 caractères au moins, avec des chiffres et des lettres.';

describe('normalizePseudo', () => {
  it('trims the spaces and writes the pseudo in the form of the Worker', () => {
    expect(normalizePseudo('  Issoufi ')).toBe('Issoufi');
    expect(normalizePseudo('Ｉｓｓｏｕｆｉ')).toBe('Issoufi');
  });

  it.each([[null], [undefined], [42]])('gives an empty pseudo for %j', (value) => {
    expect(normalizePseudo(value)).toBe('');
  });
});

describe('validatePseudo', () => {
  it.each([['Issoufi'], ['abc'], ['a'.repeat(20)], ['Élodie_2-b'], [' Issoufi ']])(
    'accepts %j',
    (pseudo) => {
      expect(validatePseudo(pseudo)).toBeNull();
    }
  );

  it.each([['ab'], ['a'.repeat(21)], ['Issou fi'], ['Issoufi!'], ['Иван'], ['名前名']])(
    'refuses %j',
    (pseudo) => {
      expect(validatePseudo(pseudo)).toBe(PSEUDO_RULE);
    }
  );

  it.each([[''], ['   '], [null], [undefined]])('asks for a pseudo for %j', (pseudo) => {
    expect(validatePseudo(pseudo)).toBe('Choisissez un pseudo.');
  });
});

describe('validateEmail', () => {
  it.each([['adam@exemple.fr'], [' adam@exemple.fr '], ['a.b+c@d.co.uk']])(
    'accepts %j',
    (email) => {
      expect(validateEmail(email)).toBeNull();
    }
  );

  it.each([['adam'], ['adam@exemple'], ['@exemple.fr'], ['adam @exemple.fr'], ['a@b@c.fr']])(
    'refuses %j',
    (email) => {
      expect(validateEmail(email)).toBe('Cette adresse e-mail n’est pas valide.');
    }
  );

  it.each([[''], ['  '], [null], [42]])('asks for an address for %j', (email) => {
    expect(validateEmail(email)).toBe('Indiquez votre adresse e-mail.');
  });
});

describe('validateCurrentPassword', () => {
  it('accepts any password, which the Worker alone checks', () => {
    expect(validateCurrentPassword('x')).toBeNull();
    expect(validateCurrentPassword(' ')).toBeNull();
  });

  it.each([[''], [null], [undefined], [42]])('asks for a password for %j', (password) => {
    expect(validateCurrentPassword(password)).toBe('Indiquez votre mot de passe.');
  });
});

describe('validateNewPassword', () => {
  it.each([['echecs2026'], ['a'.repeat(127) + '1'], ['échecs２０２６'], ['échec 2026']])(
    'accepts %j',
    (password) => {
      expect(validateNewPassword(password)).toBeNull();
    }
  );

  it.each([['echecs202'], ['echecsechecs'], ['2026202620'], ['----------']])(
    'refuses %j',
    (password) => {
      expect(validateNewPassword(password)).toBe(PASSWORD_RULE);
    }
  );

  it('refuses a password over 128 characters', () => {
    expect(validateNewPassword(`${'a'.repeat(128)}1`)).toBe('128 caractères au plus.');
  });

  it.each([[''], [null], [undefined]])('asks for a password for %j', (password) => {
    expect(validateNewPassword(password)).toBe('Indiquez votre mot de passe.');
  });
});

describe('validateConfirmation', () => {
  it('accepts the same password', () => {
    expect(validateConfirmation({ password: 'echecs2026', confirmation: 'echecs2026' })).toBeNull();
  });

  it.each([['echecs2027'], [''], ['echecs2026 ']])('refuses %j', (confirmation) => {
    expect(validateConfirmation({ password: 'echecs2026', confirmation })).toBe(
      'Les deux mots de passe ne sont pas les mêmes.'
    );
  });
});

describe('hasErrors', () => {
  it('finds a message', () => {
    expect(hasErrors({ email: null, password: 'Indiquez votre mot de passe.' })).toBe(true);
  });

  it.each([[{}], [{ email: null, password: undefined }], [null], [undefined]])(
    'finds none in %j',
    (errors) => {
      expect(hasErrors(errors)).toBe(false);
    }
  );
});
