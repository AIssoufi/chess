/**
 * The types of the texts of the privacy policy, which `constants.js` writes and the sections of the
 * screen render.
 */

/**
 * @typedef {object} TextLink
 * @property {string} text The text of the link.
 * @property {string} [to] The path of the screen of the app it leads to, as `ROUTE_PATHS` gives it.
 * @property {string} [href] The address outside the app it leads to, such as a `mailto:` one, when
 *   it has no `to`.
 */

/**
 * @typedef {string | TextLink} TextPart A piece of a paragraph: plain text, or a link inside the
 *   sentence.
 */

/**
 * @typedef {readonly TextPart[]} Paragraph A paragraph of the policy, its pieces in order.
 */

/**
 * @typedef {object} PrivacySectionEntry
 * @property {string} id The id of the section, in French as the address shows it, which a link can
 *   target (`/confidentialite#cookies`).
 * @property {string} title Its heading.
 * @property {readonly Paragraph[]} paragraphs Its paragraphs, in order.
 */

export {};
