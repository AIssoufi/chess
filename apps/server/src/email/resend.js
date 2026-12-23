import { REPLY_TO_ADDRESS, RESEND_API_URL } from './constants.js';

/**
 * An e-mail to send to one address.
 *
 * @typedef {object} OutgoingEmail
 * @property {string} to The address of the reader.
 * @property {string} subject The subject.
 * @property {string} text The body as plain text.
 * @property {string} html The body as an HTML page.
 */

/**
 * Sends one e-mail.
 *
 * @callback SendEmail
 * @param {OutgoingEmail} email The e-mail.
 * @returns {Promise<void>} Settles once Resend accepted it; rejects when it refused it.
 */

/**
 * Builds the function that sends the e-mails of the accounts through the HTTP API of Resend, with
 * `fetch`, so that no SDK is bundled (docs/architecture/server.md, « E-mails »). An answer of the
 * player goes to `REPLY_TO_ADDRESS`.
 *
 * @param {object} params
 * @param {string} params.apiKey The key of the API of Resend, the secret `RESEND_API_KEY`.
 * @param {string} params.from The sender, on a domain verified at Resend, such as
 *   `Jeu d'échecs <noreply@mail.issoufi.fr>`.
 * @returns {SendEmail} The function that sends an e-mail; it rejects with the status of Resend
 *   when Resend refuses it, and never with the address or the content of the e-mail.
 */
export function createResendSender({ apiKey, from }) {
  return async ({ to, subject, text, html }) => {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], reply_to: REPLY_TO_ADDRESS, subject, text, html }),
    });
    const isRefused = !response.ok;
    if (isRefused) {
      throw new Error(`Resend refused the e-mail with the status ${response.status}`);
    }
  };
}
