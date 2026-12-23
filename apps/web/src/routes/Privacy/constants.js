import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';

/**
 * The address that the policy gives for any question about personal data, and to reach the data
 * controller: that of the privacy policy of calculator, which the owner kept (#416).
 */
export const CONTACT_EMAIL = 'contact@issoufi.fr';

/**
 * The data controller that the policy names, as the GDPR asks (article 13): the owner of the site,
 * named at the owner's decision (#416). The policy gives `CONTACT_EMAIL` alone to reach the
 * controller, without a postal address.
 */
export const DATA_CONTROLLER = 'Issoufi Adam';

/**
 * The texts of the head of the privacy policy, a screen that the mockup does not draw: built from
 * the design system (#406). Every sentence carries a no-break space before its colon.
 */
export const PRIVACY_TEXTS = Object.freeze({
  /** The heading of the screen, its name. */
  heading: SCREEN_NAMES.privacy,
  /** The sentence under the heading, that of calculator's policy said of the game. */
  lead: 'Ce que le site garde, et ce qu’il ne garde pas, avec et sans compte.',
  /** The words before the date of the last update. */
  updatedLabel: 'Mise à jour\u00a0:',
  /** The date of the last update, as `<time>` reads it: change it with each change of the texts. */
  updatedOn: '2026-12-09',
  /** That date, as players read it. */
  updatedOnLabel: '9 décembre 2026',
});

/**
 * The sections of the privacy policy, in order: what the site keeps without an account and with
 * one, the services that see a part of it (Google and GitHub, Resend, Cloudflare), the cookies,
 * where the data are and for how long, and the rights of the player. The texts follow the policy
 * of calculator (AIssoufi/calculator#264), said of the game and of the accounts of phase 3
 * (docs/architecture/data.md, and « E-mails » of docs/architecture/server.md); the owner validated
 * them, and the naming of the data controller in the rights of the player (#416).
 *
 * @type {readonly import('./types.js').PrivacySectionEntry[]}
 */
export const PRIVACY_SECTIONS = Object.freeze([
  Object.freeze({
    id: 'sans-compte',
    title: 'Sans compte',
    paragraphs: Object.freeze([
      Object.freeze([
        'Rien ne quitte votre appareil. Les parties se jouent dans votre navigateur, contre ' +
          'l’ordinateur aussi. La partie locale en cours, le thème et les réglages sont ' +
          'enregistrés dans le stockage local du navigateur (localStorage) et disparaissent si ' +
          'vous effacez ses données.',
      ]),
      Object.freeze([
        'Pour que le jeu marche hors ligne, le navigateur garde aussi une copie des fichiers du ' +
          'site, qui ne contient rien de personnel.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'avec-un-compte',
    title: 'Avec un compte',
    paragraphs: Object.freeze([
      Object.freeze([
        'Nous gardons votre adresse e-mail, votre pseudo, l’historique de vos parties locales et ' +
          'contre l’ordinateur, et vos réglages. Si vous choisissez un mot de passe, nous n’en ' +
          'gardons qu’une empreinte, qui ne permet pas de le retrouver. Nous ne gardons ni votre ' +
          'photo de profil, ni votre adresse IP. Pour bloquer les essais répétés de mot de ' +
          'passe, nous gardons une demi-heure au plus une empreinte de votre adresse IP, ' +
          'calculée avec une clé secrète, qui ne permet pas de la retrouver.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'google-et-github',
    title: 'Connexion avec Google ou GitHub',
    paragraphs: Object.freeze([
      Object.freeze([
        'Si vous vous connectez avec Google (Google LLC, États-Unis) ou GitHub (GitHub, Inc., ' +
          'États-Unis), ce service vérifie votre identité et ne nous transmet que votre nom et ' +
          'votre adresse e-mail. Ce qu’il garde de son côté relève de sa propre politique de ' +
          'confidentialité.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'e-mails',
    title: 'E-mails',
    paragraphs: Object.freeze([
      Object.freeze([
        'Les e-mails qui confirment votre adresse ou réinitialisent votre mot de passe sont ' +
          'envoyés par Resend (États-Unis), qui ne reçoit que votre adresse e-mail et le ' +
          'message. Aucune lettre d’information, aucun e-mail publicitaire.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'cookies',
    title: 'Cookies',
    paragraphs: Object.freeze([
      Object.freeze([
        'Seulement les cookies nécessaires à votre connexion, posés quand vous vous ' +
          'connectez\u00a0: le cookie de session, qui vous garde connecté, et ceux de quelques ' +
          'minutes de la connexion avec Google ou GitHub. Sans compte, aucun cookie. Aucune ' +
          'publicité, aucune mesure d’audience.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'hebergement',
    title: 'Hébergement et durée',
    paragraphs: Object.freeze([
      Object.freeze([
        'Le site et vos données sont hébergés par Cloudflare, Inc. (États-Unis), sur son réseau ' +
          'mondial\u00a0: les comptes, les parties et les réglages sont enregistrés dans sa ' +
          'base de données D1. Ils sont gardés tant que votre compte existe. À la suppression ' +
          'de votre compte, ils sont effacés de nos serveurs sous 30\u00a0jours.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'vos-droits',
    title: 'Vos droits',
    paragraphs: Object.freeze([
      Object.freeze([
        'Vous pouvez supprimer votre compte, et avec lui vos données, depuis les ',
        Object.freeze({ text: SCREEN_NAMES.settings, to: ROUTE_PATHS.settings }),
        `. Le responsable du traitement est ${DATA_CONTROLLER}, joignable à ${CONTACT_EMAIL}. ` +
          'Pour toute question, pour obtenir une copie de vos données ou pour les faire ' +
          'corriger\u00a0: ',
        Object.freeze({ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }),
        '. Vous pouvez aussi adresser une réclamation à la CNIL.',
      ]),
    ]),
  }),
]);
