import {
  EMAIL_COLORS,
  GREETING,
  HTML_ENTITIES,
  HTML_SPECIAL_CHARACTERS,
  LINK_INTRO,
  NBSP,
  PASSWORD_RESET_EMAIL_TEXTS,
  SIGNATURE,
  VERIFICATION_EMAIL_TEXTS,
} from './constants.js';

/**
 * An e-mail ready to be sent: its subject, and its body as text and as HTML.
 *
 * @typedef {object} EmailContent
 * @property {string} subject The subject.
 * @property {string} text The body as plain text, for the clients that show no HTML.
 * @property {string} html The body as an HTML page.
 */

/**
 * Writes a text so that HTML shows it as it is: each character of `HTML_ENTITIES` becomes its
 * entity.
 *
 * @param {string} text The text, such as a link that Better Auth built.
 * @returns {string} The text, safe inside an element or a quoted attribute.
 * @example
 * escapeHtml('a?b=1&c="2"'); // 'a?b=1&amp;c=&quot;2&quot;'
 */
export function escapeHtml(text) {
  return text.replace(HTML_SPECIAL_CHARACTERS, (character) => HTML_ENTITIES[character]);
}

/**
 * Writes an e-mail of the accounts, which gives the reader one link to open: a greeting, the
 * lead, a button and the link as text, how long it works and what to do with an e-mail nobody
 * asked for.
 *
 * @param {object} params
 * @param {import('./constants.js').EmailTexts} params.texts The texts of the e-mail.
 * @param {string} params.url The link to open.
 * @returns {EmailContent} The e-mail.
 */
function buildLinkEmail({ texts, url }) {
  const { subject, lead, action, lifetime, ignore } = texts;
  const text = [
    GREETING,
    lead,
    `${action}${NBSP}: ${url}`,
    `${lifetime} ${ignore}`,
    SIGNATURE,
  ].join('\n\n');
  const link = escapeHtml(url);
  const html = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8">
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:24px;background:${EMAIL_COLORS.ground};color:${EMAIL_COLORS.ink};font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
    <div style="max-width:520px;margin:0 auto;padding:24px;background:${EMAIL_COLORS.surface};border-radius:12px">
      <p>${escapeHtml(GREETING)}</p>
      <p>${escapeHtml(lead)}</p>
      <p><a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:${EMAIL_COLORS.brass};color:${EMAIL_COLORS.onBrass};font-weight:bold;text-decoration:none">${escapeHtml(action)}</a></p>
      <p>${escapeHtml(lifetime)} ${escapeHtml(ignore)}</p>
      <p style="color:${EMAIL_COLORS.inkMuted};font-size:14px">${escapeHtml(LINK_INTRO)}<br><a href="${link}" style="color:${EMAIL_COLORS.brassInk};word-break:break-all">${link}</a></p>
      <p style="color:${EMAIL_COLORS.inkMuted};font-size:14px">${escapeHtml(SIGNATURE)}</p>
    </div>
  </body>
</html>
`;
  return { subject, text, html };
}

/**
 * Writes the e-mail that confirms the address of a new account.
 *
 * @param {object} params
 * @param {string} params.url The link that confirms the address, which Better Auth built.
 * @returns {EmailContent} The e-mail.
 */
export function buildVerificationEmail({ url }) {
  return buildLinkEmail({ texts: VERIFICATION_EMAIL_TEXTS, url });
}

/**
 * Writes the e-mail that opens the choice of a new password.
 *
 * @param {object} params
 * @param {string} params.url The link to the choice of a new password, which Better Auth built.
 * @returns {EmailContent} The e-mail.
 */
export function buildPasswordResetEmail({ url }) {
  return buildLinkEmail({ texts: PASSWORD_RESET_EMAIL_TEXTS, url });
}
