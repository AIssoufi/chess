/**
 * The texts of the banner « E-mail à confirmer » of "Compte modales", and of the toast that
 * welcomes a confirmed address. The mockup does not write what follows « Renvoyer »: « Lien
 * renvoyé. » and the wait come from the sign-in screen (deviation of #439).
 */
export const EMAIL_CONFIRMATION_TEXTS = Object.freeze({
  title: 'Confirmez votre adresse e-mail',
  before: 'Un lien vous attend à ',
  after: '. Les parties classées s’ouvrent après confirmation.',
  resend: 'Renvoyer',
  resending: 'Envoi…',
  resent: 'Lien renvoyé.',
  confirmed: 'Adresse confirmée, bienvenue\u00a0!',
});

/** The icon of the banner, an envelope on a grid of 24. */
export const ENVELOPE_ICON_PATH = 'M4 4h16v16H4zM4 6l8 7 8-7';

/** The side of the icon of the banner, in pixels, as the artboard draws it. */
export const BANNER_ICON_SIZE_PX = 20;
