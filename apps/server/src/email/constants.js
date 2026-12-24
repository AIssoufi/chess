/** The route of Resend that sends one e-mail (« E-mails » of docs/architecture/server.md). */
export const RESEND_API_URL = 'https://api.resend.com/emails';

/**
 * Where a player's answer to an e-mail of the accounts goes: the contact of the site, which the
 * privacy page names, since the sender `noreply@` receives nothing.
 */
export const REPLY_TO_ADDRESS = 'contact@issoufi.fr';

/** The non-breaking space that French puts before `:`, `!`, `?` and `;`. */
export const NBSP = String.fromCodePoint(0xa0);

/**
 * The texts of an e-mail of the accounts, in French.
 *
 * @typedef {object} EmailTexts
 * @property {string} subject The subject.
 * @property {string} lead The sentence before the link.
 * @property {string} action The text of the button that opens the link.
 * @property {string} lifetime How long the link works.
 * @property {string} ignore What to do with an e-mail that nobody asked for.
 */

/** The greeting at the top of every e-mail. */
export const GREETING = 'Bonjour,';

/** The sentence that gives the link as text, for the e-mail clients that show no button. */
export const LINK_INTRO = `Si le bouton ne s’ouvre pas, copiez ce lien dans votre navigateur${NBSP}:`;

/** The signature at the bottom of every e-mail. */
export const SIGNATURE = 'Jeu d’échecs · chess.issoufi.fr';

/** The e-mail that confirms the address of a new account, sent at sign-up. */
export const VERIFICATION_EMAIL_TEXTS = Object.freeze({
  subject: 'Confirmez votre adresse e-mail',
  lead: `Bienvenue sur Jeu d’échecs${NBSP}! Confirmez votre adresse e-mail avec ce lien.`,
  action: 'Confirmer mon adresse',
  lifetime: 'Le lien est valable 24 heures.',
  ignore: 'Si vous n’avez pas créé de compte, ignorez cet e-mail.',
});

/** The e-mail that opens the choice of a new password, sent by « Mot de passe oublié ? ». */
export const PASSWORD_RESET_EMAIL_TEXTS = Object.freeze({
  subject: 'Choisissez un nouveau mot de passe',
  lead: 'Vous avez demandé à changer le mot de passe de votre compte.',
  action: 'Choisir un nouveau mot de passe',
  lifetime: 'Le lien est valable 1 heure.',
  ignore: `Si vous n’avez rien demandé, ignorez cet e-mail${NBSP}: votre mot de passe ne change pas.`,
});

/** The characters that HTML gives a meaning to, each with the entity that writes it as text. */
export const HTML_ENTITIES = Object.freeze({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
});

/** The characters of `HTML_ENTITIES`, which `escapeHtml` replaces. */
export const HTML_SPECIAL_CHARACTERS = /[&<>"']/g;

/**
 * The colors of the e-mails, the values of the light theme of `tokens.json`, in
 * `apps/web/src/design-system/`: an e-mail client reads no stylesheet nor CSS variable, so the HTML
 * of an e-mail writes them in its styles.
 */
export const EMAIL_COLORS = Object.freeze({
  ground: '#f5f1e8',
  surface: '#ffffff',
  ink: '#1a1d1b',
  inkMuted: '#5c645f',
  brass: '#e3b448',
  onBrass: '#1a1305',
  brassInk: '#8a5f00',
});
