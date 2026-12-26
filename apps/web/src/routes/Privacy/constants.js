import { SCREEN_NAMES } from '../constants.js';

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
  updatedOn: '2026-12-26',
  /** That date, as players read it. */
  updatedOnLabel: '26 décembre 2026',
});

/**
 * The sections of the privacy policy, in order: what the site keeps without an account and with
 * one, the e-mails (Resend), the cookies, where the data are and for how long (Cloudflare), and
 * the rights of the player. Each sentence says only what the code does today (#492): a function to
 * come, such as the sign-in with Google or GitHub or the deletion from
 * the settings, brings its sentences with it, which the owner settled (#416, #492, #512). The
 * durations come from `apps/server/src/auth/constants.js` and from the retention of Cloudflare and
 * of Resend (docs/account-deletion.md).
 *
 * @type {readonly import('./types.js').PrivacySectionEntry[]}
 */
export const PRIVACY_SECTIONS = Object.freeze([
  Object.freeze({
    id: 'sans-compte',
    title: 'Sans compte',
    paragraphs: Object.freeze([
      Object.freeze([
        'Vos parties et vos réglages ne quittent pas votre appareil. Les parties se jouent dans ' +
          'votre navigateur, contre l’ordinateur aussi. La dernière partie locale, la ' +
          'dernière partie contre l’ordinateur, le thème et les réglages sont enregistrés dans ' +
          'le stockage local du navigateur (localStorage) et disparaissent si vous effacez ses ' +
          'données.',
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
        'Nous gardons votre adresse e-mail et sa confirmation, votre pseudo, et les dates de ' +
          'création et de modification de votre compte. De votre mot de passe, nous ne gardons ' +
          'qu’une empreinte, qui ne permet pas de le retrouver. Pour chaque connexion, nous ' +
          'gardons un identifiant de session et ses dates. Si vous demandez un nouveau mot de ' +
          'passe, nous gardons aussi le code du lien, valable une heure.',
      ]),
      Object.freeze([
        'Nous gardons les parties que vous terminez en étant connecté, sur un écran ou contre ' +
          'l’ordinateur\u00a0: leurs coups, leur mode, leur résultat, la façon dont elles se sont ' +
          'terminées et la date de leur fin, et, contre l’ordinateur, son niveau et votre camp. ' +
          'Aucun autre joueur ne les voit. Une partie quittée avant la fin, terminée sans être ' +
          'connecté ou qui n’a pas pu nous parvenir, faute de réseau par exemple, n’est pas ' +
          'gardée dans votre compte. Nous gardons aussi vos ' +
          'réglages, dont le thème, pour que vous les retrouviez sur vos autres appareils. ' +
          'Après une déconnexion, ils restent sur l’appareil. Nous ne gardons ni votre photo de ' +
          'profil, ni votre navigateur, ni votre adresse IP. Pour limiter les demandes répétées ' +
          '(connexion, création de compte, e-mails), nous gardons une empreinte de votre ' +
          'adresse IP, calculée avec une clé secrète, sans laquelle elle ne permet pas de la ' +
          'retrouver. Cette empreinte est effacée une demi-heure au plus après votre dernière ' +
          'demande.',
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
          'message. Resend les garde 30\u00a0jours, et 7\u00a0jours de plus dans ses ' +
          'sauvegardes. Aucune lettre d’information, aucun e-mail publicitaire.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'cookies',
    title: 'Cookies',
    paragraphs: Object.freeze([
      Object.freeze([
        'Un seul cookie, nécessaire à votre connexion et posé quand vous vous connectez\u00a0: ' +
          'le cookie de session, qui vous garde connecté 7\u00a0jours au plus. Le stockage ' +
          'local du navigateur retient aussi que vous êtes connecté, jusqu’à votre ' +
          'déconnexion. Sans compte, aucun cookie. Aucune publicité, aucune mesure d’audience.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'hebergement',
    title: 'Hébergement et durée',
    paragraphs: Object.freeze([
      Object.freeze([
        'Le site et les comptes sont hébergés par Cloudflare, Inc. (États-Unis), sur son réseau ' +
          'mondial\u00a0: les données de votre compte sont enregistrées dans sa base de données ' +
          'D1. Elles sont gardées tant que votre compte existe. À la suppression de votre ' +
          'compte, elles sont effacées de cette base, puis disparaissent de ses sauvegardes au ' +
          'bout de 7\u00a0jours.',
      ]),
    ]),
  }),
  Object.freeze({
    id: 'vos-droits',
    title: 'Vos droits',
    paragraphs: Object.freeze([
      Object.freeze([
        'Pour supprimer votre compte et vos données, écrivez à ',
        Object.freeze({ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }),
        `. Le responsable du traitement est ${DATA_CONTROLLER}, joignable à la même adresse pour ` +
          'toute question, pour obtenir une copie de vos données ou pour les faire corriger. ' +
          'Vous pouvez aussi adresser une réclamation à la CNIL.',
      ]),
    ]),
  }),
]);
