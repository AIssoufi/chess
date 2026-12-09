import { describe, expect, it } from 'vitest';
import { AccountRequestError } from '../../../account/errors.js';
import { getFormErrors } from './errors.js';

describe('getFormErrors', () => {
  it('has no message without an error', () => {
    expect(getFormErrors(null)).toEqual({ fields: {}, form: null });
    expect(getFormErrors(undefined)).toEqual({ fields: {}, form: null });
  });

  it.each([
    ['PSEUDO_TAKEN', 'pseudo', 'Ce pseudo est déjà pris. Essayez-en un autre.'],
    [
      'INVALID_PSEUDO',
      'pseudo',
      'De 3 à 20 caractères\u00a0: lettres, chiffres, _ ou -, sans espace.',
    ],
    [
      'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
      'email',
      'Un compte existe déjà avec cette adresse. Connectez-vous plutôt.',
    ],
    ['INVALID_EMAIL', 'email', 'Cette adresse e-mail n’est pas valide.'],
    ['PASSWORD_TOO_SHORT', 'password', '10 caractères au moins, avec des chiffres et des lettres.'],
    ['PASSWORD_TOO_WEAK', 'password', '10 caractères au moins, avec des chiffres et des lettres.'],
    ['PASSWORD_TOO_LONG', 'password', '128 caractères au plus.'],
  ])('places %s under the field %s', (code, field, message) => {
    expect(getFormErrors(new AccountRequestError({ code }))).toEqual({
      fields: { [field]: message },
      form: null,
    });
  });

  it.each([
    ['INVALID_EMAIL_OR_PASSWORD', 'Adresse e-mail ou mot de passe incorrect.'],
    ['NETWORK_ERROR', 'Pas de connexion internet. Vérifiez le réseau, puis réessayez.'],
    ['INVALID_TOKEN', 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.'],
    ['toString', 'Le serveur ne répond pas. Réessayez dans un instant.'],
  ])('places %s above the form', (code, message) => {
    expect(getFormErrors(new AccountRequestError({ code }))).toEqual({ fields: {}, form: message });
  });

  it('places an error that is not of the API above the form, as a server error', () => {
    expect(getFormErrors(new Error('Boom.'))).toEqual({
      fields: {},
      form: 'Le serveur ne répond pas. Réessayez dans un instant.',
    });
  });
});
