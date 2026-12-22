import { describe, expect, it } from 'vitest';
import { NBSP } from '../../src/email/constants.js';
import {
  buildPasswordResetEmail,
  buildVerificationEmail,
  escapeHtml,
} from '../../src/email/templates.js';

/** A link as Better Auth builds it, with the characters that HTML escapes. */
const URL_WITH_QUERY = 'https://chess.issoufi.fr/api/auth/verify-email?token=a.b&callbackURL=%2F';

describe('escapeHtml', () => {
  it('writes each character that HTML gives a meaning to as its entity', () => {
    expect(escapeHtml(`<a href="x">L'&</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;L&#39;&amp;&lt;/a&gt;'
    );
  });

  it('keeps any other text, accents included, as it is', () => {
    expect(escapeHtml('Jeu d’échecs')).toBe('Jeu d’échecs');
    expect(escapeHtml('')).toBe('');
  });
});

describe('buildVerificationEmail', () => {
  const email = buildVerificationEmail({ url: URL_WITH_QUERY });

  it('has the subject of the confirmation of the address', () => {
    expect(email.subject).toBe('Confirmez votre adresse e-mail');
  });

  it('promises no function that the site does not have, such as ranked games', () => {
    expect(email.text).not.toMatch(/classée|classement|historique|\belo\b|\bamis?\b|défi/i);
  });

  it('gives the link in the text, after the text of the button', () => {
    expect(email.text).toContain(`Confirmer mon adresse${NBSP}: ${URL_WITH_QUERY}`);
    expect(email.text).toContain('Le lien est valable 24 heures.');
    expect(email.text.startsWith('Bonjour,')).toBe(true);
  });

  it('gives the link, escaped, in the button and as text in the HTML', () => {
    const link = 'https://chess.issoufi.fr/api/auth/verify-email?token=a.b&amp;callbackURL=%2F';

    expect(email.html).toContain(`<a href="${link}"`);
    expect(email.html.split(link)).toHaveLength(4);
    expect(email.html).not.toContain('&callbackURL');
    expect(email.html).toContain('<html lang="fr">');
    expect(email.html).toContain('Bienvenue sur Jeu d’échecs');
  });

  it('cannot be broken by a link that holds HTML', () => {
    const { html } = buildVerificationEmail({ url: 'https://x.test/"><script>alert(1)</script>' });

    expect(html).not.toContain('<script>');
    expect(html).toContain('&quot;&gt;&lt;script&gt;');
  });
});

describe('buildPasswordResetEmail', () => {
  const email = buildPasswordResetEmail({
    url: 'https://chess.issoufi.fr/api/auth/reset-password/t',
  });

  it('has the subject and the lifetime of the password reset', () => {
    expect(email.subject).toBe('Choisissez un nouveau mot de passe');
    expect(email.text).toContain('Le lien est valable 1 heure.');
    expect(email.text).toContain(
      `Choisir un nouveau mot de passe${NBSP}: https://chess.issoufi.fr/api/auth/reset-password/t`
    );
    expect(email.html).toContain('href="https://chess.issoufi.fr/api/auth/reset-password/t"');
  });

  it('tells a reader who asked nothing that the password stays', () => {
    expect(email.text).toContain(`ignorez cet e-mail${NBSP}: votre mot de passe ne change pas.`);
  });
});
