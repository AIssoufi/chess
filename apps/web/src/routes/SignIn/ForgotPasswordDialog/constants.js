/**
 * The texts of « Mot de passe oublié » and of « Lien envoyé », as "Compte modales" writes them.
 * The sentence of the e-mail sent takes the address from `SENT_DESCRIPTION`, and the wait before
 * the next one, from `RESEND_DELAY_S` of the account.
 */
export const FORGOT_PASSWORD_TEXTS = Object.freeze({
  title: 'Mot de passe oublié',
  description:
    'Indiquez l’adresse de votre compte, nous vous envoyons un lien pour choisir un nouveau mot ' +
    'de passe.',
  cancel: 'Annuler',
  send: 'Envoyer le lien',
  sending: 'Envoi…',
  sentTitle: 'Vérifiez vos e-mails',
  notReceived: 'Rien reçu\u00a0? Regardez dans les indésirables ou ',
  resend: 'renvoyez le lien',
  back: 'Retour à la connexion',
});

/** The two parts of the sentence of « Lien envoyé », around the address the link went to. */
export const SENT_DESCRIPTION = Object.freeze({
  before: 'Si un compte existe pour ',
  after: ', un lien vous attend. Il est valable 1\u00a0heure.',
});

/** The icon of « Vérifiez vos e-mails », an envelope on a grid of 24. */
export const ENVELOPE_ICON_PATH = 'M4 4h16v16H4zM4 6l8 7 8-7';

/** The side of the envelope, in pixels, as the artboard draws it in its tile. */
export const ENVELOPE_ICON_SIZE_PX = 20;
