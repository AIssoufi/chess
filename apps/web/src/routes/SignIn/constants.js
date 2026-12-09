import { SCREEN_NAMES } from '../constants.js';

/**
 * The texts of the sign-in screen, as the "Connexion" and "Mobile connexion" artboards and the
 * account dialogs of "Compte modales" write them. The help of the pseudo is the one the designer
 * chose (#425). The texts that the mockup does not write wait for the designer (deviations of
 * #439): the placeholder of a new password, the line on the privacy policy, and the confirmation
 * of a new password.
 */
export const SIGN_IN_TEXTS = Object.freeze({
  heading: 'Chaque partie compte.',
  lead:
    'Un compte gratuit pour garder votre historique, gagner des points Elo et grimper au ' +
    'classement.',
  perksLabel: 'Ce que garde un compte',
  tabsLabel: 'Connexion ou inscription',
  signInTab: 'Se connecter',
  signUpTab: 'Créer un compte',
  pseudoLabel: 'Pseudo',
  pseudoHelp: '3 à 20 caractères\u00a0: lettres, chiffres, _ ou -',
  emailLabel: 'Adresse e-mail',
  emailPlaceholder: 'vous@exemple.fr',
  passwordLabel: 'Mot de passe',
  newPasswordPlaceholder: '10 caractères minimum',
  newPasswordHelp: 'Avec des chiffres et des lettres.',
  forgotPassword: 'Mot de passe oublié\u00a0?',
  signIn: 'Se connecter',
  signingIn: 'Connexion…',
  signUp: 'Créer mon compte',
  signingUp: 'Création…',
  withoutAccount: 'Continuer sans compte',
  privacyBefore: 'Ce que le site garde de votre compte\u00a0: ',
  privacyLink: SCREEN_NAMES.privacy,
  privacyAfter: '.',
  passwordSaved: 'Mot de passe enregistré. Connectez-vous avec le nouveau.',
});

/**
 * The advantages of an account beside the card, as the "Connexion" artboard lists them, each with
 * the path of its stroke icon on a grid of 24.
 */
export const SIGN_IN_PERKS = Object.freeze([
  Object.freeze({
    title: 'Historique complet',
    text: 'Revoyez chaque partie coup par coup et partagez-la.',
    iconPath: 'M3 3v18h18M7 14l4-4 3 3 5-6',
  }),
  Object.freeze({
    title: 'Classement Elo',
    text: 'Un classement par cadence\u00a0: bullet, blitz, rapide, classique.',
    iconPath:
      'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  }),
  Object.freeze({
    title: 'Amis et défis',
    text: 'Ajoutez des amis, défiez-les depuis le salon.',
    iconPath:
      'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  }),
  Object.freeze({
    title: 'Pseudo réservé',
    text: 'Votre nom apparaît dans les commentaires et le classement.',
    iconPath: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  }),
]);

/**
 * The rules of a pseudo and of a password, the same as those of the Worker
 * (`apps/server/src/profile/constants.js` and `apps/server/src/auth/constants.js`), so that the
 * form shows a mistake before it sends anything; `apps/server/test/account-rules.test.js` checks
 * that they stay equal.
 */
export const ACCOUNT_RULES = Object.freeze({
  pseudoPattern: /^[\p{Script=Latin}0-9_-]{3,20}$/u,
  pseudoNormalizationForm: 'NFKC',
  passwordMinLength: 10,
  passwordMaxLength: 128,
  letterPattern: /\p{L}/u,
  digitPattern: /\p{Nd}/u,
});

/**
 * The shape of an e-mail address that the form accepts before it sends it: some text, an `@`, a
 * domain with a dot, without spaces. Better Auth checks the address itself.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The fields of the forms of the screen, which the errors of the API concern. */
export const FORM_FIELDS = Object.freeze({
  pseudo: 'pseudo',
  email: 'email',
  password: 'password',
  confirmation: 'confirmation',
});

/** The autocomplete values of the fields, which password managers read. */
export const AUTOCOMPLETE = Object.freeze({
  pseudo: 'username',
  email: 'email',
  currentPassword: 'current-password',
  newPassword: 'new-password',
});
