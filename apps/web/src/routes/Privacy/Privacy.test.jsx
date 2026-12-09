import { act, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRIVACY_TEXTS } from './constants.js';
import { Privacy } from './Privacy.jsx';

/** The space that French typography puts before a colon, which never breaks a line. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

/** The headings of the sections, in the order of the screen. */
const SECTION_TITLES = Object.freeze([
  'Sans compte',
  'Avec un compte',
  'Connexion avec Google ou GitHub',
  'E-mails',
  'Cookies',
  'Hébergement et durée',
  'Vos droits',
]);

/** Opens the screen at its address, as the router does. */
function openPrivacy() {
  render(
    <MemoryRouter initialEntries={['/confidentialite']}>
      <Privacy />
    </MemoryRouter>
  );
}

/**
 * Reads the text of a section of the screen, its heading aside.
 *
 * @param {string} title The heading of the section.
 */
function readSection(title) {
  const section = screen.getByRole('region', { name: title });
  return [...section.querySelectorAll('p')].map((paragraph) => paragraph.textContent).join(' ');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Privacy', () => {
  it('heads the screen with the name of the policy, and names the document after it', () => {
    openPrivacy();

    const main = screen.getByRole('main');
    expect(main.className).toBe('privacy');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Politique de confidentialité'
    );
    expect(document.title).toBe("Politique de confidentialité · Jeu d'échecs");
  });

  it('says what the page is about, then the date of its last update', () => {
    openPrivacy();

    expect(screen.getByText(/^Ce que le site garde/).textContent).toBe(
      'Ce que le site garde, et ce qu’il ne garde pas, avec et sans compte.'
    );
    const date = screen.getByText('9 décembre 2026');
    expect(date.tagName).toBe('TIME');
    expect(date.getAttribute('datetime')).toBe('2026-12-09');
    expect(date.parentElement.textContent).toBe(`Mise à jour${NO_BREAK_SPACE}: 9 décembre 2026`);
  });

  it('writes the date of the update as players read the date that `<time>` reads', () => {
    const format = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

    expect(format.format(new Date(PRIVACY_TEXTS.updatedOn))).toBe(PRIVACY_TEXTS.updatedOnLabel);
  });

  it('shows its sections in order, each a region named by its heading', () => {
    openPrivacy();

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    ).toEqual(SECTION_TITLES);
    for (const title of SECTION_TITLES) {
      expect(screen.getByRole('region', { name: title }).getAttribute('id')).not.toBe('');
    }
  });

  it('gives each section an id of the address, in French', () => {
    openPrivacy();

    expect(screen.getAllByRole('region').map((section) => section.getAttribute('id'))).toEqual([
      'sans-compte',
      'avec-un-compte',
      'google-et-github',
      'e-mails',
      'cookies',
      'hebergement',
      'vos-droits',
    ]);
  });

  it('says what stays on the device without an account', () => {
    openPrivacy();

    const text = readSection('Sans compte');
    for (const kept of ['partie locale en cours', 'thème', 'réglages', 'localStorage']) {
      expect(text).toContain(kept);
    }
    expect(text).toContain('Rien ne quitte votre appareil.');
  });

  it('names each kind of data that an account keeps, and what it never keeps', () => {
    openPrivacy();

    const text = readSection('Avec un compte');
    for (const kept of [
      'adresse e-mail',
      'pseudo',
      'historique de vos parties',
      'réglages',
      'mot de passe',
    ]) {
      expect(text).toContain(kept);
    }
    expect(text).toContain('ni votre photo de profil, ni votre adresse IP');
    expect(text).toContain(
      'Pour bloquer les essais répétés de mot de passe, nous gardons une demi-heure au plus ' +
        'une empreinte de votre adresse IP, calculée avec une clé secrète, qui ne permet pas de ' +
        'la retrouver.'
    );
  });

  it('names each service that sees a part of the data', () => {
    openPrivacy();

    expect(readSection('Connexion avec Google ou GitHub')).toMatch(/Google LLC.*GitHub, Inc\./);
    expect(readSection('E-mails')).toContain('Resend');
    expect(readSection('Hébergement et durée')).toMatch(/Cloudflare, Inc\..*base de données D1/);
  });

  it('keeps only the cookies of the sign-in, and neither advertising nor tracking', () => {
    openPrivacy();

    const text = readSection('Cookies');
    expect(text).toContain('le cookie de session');
    expect(text).toContain('Sans compte, aucun cookie.');
    expect(text).toContain('Aucune publicité, aucune mesure d’audience.');
  });

  it('says how long the data stay, and how to have an account deleted', () => {
    openPrivacy();

    expect(readSection('Hébergement et durée')).toContain(
      `effacés de nos serveurs sous 30${NO_BREAK_SPACE}jours`
    );
    const rights = screen.getByRole('region', { name: 'Vos droits' });
    expect(within(rights).getByRole('link', { name: 'Paramètres' }).getAttribute('href')).toBe(
      '/parametres'
    );
    expect(
      within(rights).getByRole('link', { name: 'contact@issoufi.fr' }).getAttribute('href')
    ).toBe('mailto:contact@issoufi.fr');
    expect(readSection('Vos droits')).toContain('supprimer votre compte');
  });

  it('names the data controller and the address that reaches it, before the questions', () => {
    openPrivacy();

    expect(readSection('Vos droits')).toContain(
      'depuis les Paramètres. Le responsable du traitement est Issoufi Adam, joignable à ' +
        'contact@issoufi.fr. Pour toute question,'
    );
    const rights = screen.getByRole('region', { name: 'Vos droits' });
    expect(within(rights).getAllByRole('link', { name: 'contact@issoufi.fr' })).toHaveLength(1);
  });

  it('puts a no-break space, never a plain one, before each colon', () => {
    openPrivacy();

    const text = screen.getByRole('main').textContent;
    expect(text).not.toMatch(/ :/);
    expect(text.split(`${NO_BREAK_SPACE}:`)).toHaveLength(text.split(':').length);
  });

  it('leaves the scroll of the window to the frame of the app, even after a link', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const scrollIntoView = vi
      .spyOn(Element.prototype, 'scrollIntoView')
      .mockImplementation(() => {});
    const router = createMemoryRouter(
      [
        { path: '/parametres', element: <main>Paramètres</main> },
        { path: '/confidentialite', element: <Privacy /> },
      ],
      { initialEntries: ['/parametres'] }
    );
    render(<RouterProvider router={router} />);

    await act(() => router.navigate('/confidentialite#cookies'));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(PRIVACY_TEXTS.heading);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
