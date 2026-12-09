import { afterEach, describe, expect, it, vi } from 'vitest';
import { RESEND_API_URL } from '../../src/email/constants.js';
import { createResendSender } from '../../src/email/resend.js';

/** The sender of the tests. */
const FROM = "Jeu d'échecs <noreply@mail.issoufi.fr>";

/** An e-mail of the tests. */
const EMAIL = Object.freeze({
  to: 'adam@exemple.fr',
  subject: 'Confirmez votre adresse e-mail',
  text: 'Bonjour,',
  html: '<p>Bonjour,</p>',
});

/**
 * Stands for the API of Resend, which answers every request with a status.
 *
 * @param {number} status The status of its answers.
 * @returns {import('vitest').MockInstance} The spy of `fetch`.
 */
function stubResend(status) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => Response.json({ id: 'email-1' }, { status }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createResendSender', () => {
  it('posts the e-mail to Resend with its key, from the sender, to one address', async () => {
    const fetchSpy = stubResend(200);
    await createResendSender({ apiKey: 're_test', from: FROM })(EMAIL);

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(RESEND_API_URL);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      Authorization: 'Bearer re_test',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(init.body)).toEqual({
      from: FROM,
      to: ['adam@exemple.fr'],
      reply_to: 'contact@issoufi.fr',
      subject: EMAIL.subject,
      text: EMAIL.text,
      html: EMAIL.html,
    });
  });

  it.each([[400], [403], [422], [429], [500]])(
    'rejects when Resend answers %i, without the address in the error',
    async (status) => {
      stubResend(status);
      const sending = createResendSender({ apiKey: 're_test', from: FROM })(EMAIL);

      await expect(sending).rejects.toThrow(`Resend refused the e-mail with the status ${status}`);
      await expect(sending).rejects.not.toThrow(/adam@exemple\.fr/);
    }
  );

  it('rejects when Resend cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network connection lost.'));

    await expect(createResendSender({ apiKey: 're_test', from: FROM })(EMAIL)).rejects.toThrow(
      'Network connection lost.'
    );
  });
});
