import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';

/**
 * The screens that need an account, which the sign-in leads back to when they sent the visitor
 * there. The list is closed, so that nothing else can choose where a sign-in leads.
 */
export const RETURN_PATHS = Object.freeze([ROUTE_PATHS.history]);

/**
 * The texts of the sign-in screen, as the "Connexion" and "Mobile connexion" artboards and the
 * account dialogs of "Compte modales" write them. The help of the pseudo is the one the designer
 * chose (#425). The texts that the mockup does not write wait for the designer (deviations of
 * #439): the placeholder of a new password, the line on the privacy policy, and the confirmation
 * of a new password. The heading and the lead say what an account gives today; « Chaque partie
 * compte. », its lead and the list of advantages come back with the history and the ranking (#516).
 */
export const SIGN_IN_TEXTS = Object.freeze({
  heading: 'Votre pseudo vous attend.',
  lead: 'Un compte gratuit vous réserve un pseudo.',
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
