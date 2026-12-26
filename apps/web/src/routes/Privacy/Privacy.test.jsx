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
    const date = screen.getByText('26 décembre 2026');
    expect(date.tagName).toBe('TIME');
    expect(date.getAttribute('datetime')).toBe('2026-12-26');
    expect(date.parentElement.textContent).toBe(`Mise à jour${NO_BREAK_SPACE}: 26 décembre 2026`);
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
      'e-mails',
      'cookies',
      'hebergement',
      'vos-droits',
    ]);
  });

  it('says what stays on the device without an account', () => {
    openPrivacy();

    const text = readSection('Sans compte');
    // Word for word, as the owner approved it (deviation #512).
    expect(text).toContain(
      'La dernière partie locale, la dernière partie contre l’ordinateur, le thème et les ' +
        'réglages sont enregistrés dans le stockage local du navigateur (localStorage) et ' +
        'disparaissent si vous effacez ses données.'
    );
    expect(text).toContain('Vos parties et vos réglages ne quittent pas votre appareil.');
  });

  it('names each kind of data that an account keeps, and what it never keeps', () => {
    openPrivacy();

    const text = readSection('Avec un compte');
    for (const kept of [
      'adresse e-mail',
      'pseudo',
      'mot de passe',
      'identifiant de session',
      'code du lien, valable une heure',
    ]) {
      expect(text).toContain(kept);
    }
    expect(text).not.toContain('Vos parties restent sur votre appareil');
    // The sentences that the owner approved, word for word (#512).
    expect(text).toContain(
      'Nous gardons les parties que vous terminez en étant connecté, sur un écran ou contre ' +
        'l’ordinateur\u00a0: leurs coups, leur mode, leur résultat, la façon dont elles se sont ' +
        'terminées et la date de leur fin, et, contre l’ordinateur, son niveau et votre camp. ' +
        'Aucun autre joueur ne les voit. Une partie quittée avant la fin, terminée sans être ' +
        'connecté ou qui n’a pas pu nous parvenir, faute de réseau par exemple, n’est pas gardée ' +
        'dans votre compte.'
    );
    expect(text).toContain(
      'Nous gardons aussi vos réglages, dont le thème, pour que vous les retrouviez sur vos ' +
        'autres appareils. Après une déconnexion, ils restent sur l’appareil.'
    );
    expect(text).toContain('ni votre photo de profil, ni votre navigateur, ni votre adresse IP');
    expect(text).toContain(
      'Cette empreinte est effacée une demi-heure au plus après votre dernière demande.'
    );
  });

  it('names each service that sees a part of the data', () => {
    openPrivacy();

    expect(readSection('E-mails')).toContain('Resend');
    expect(readSection('Hébergement et durée')).toMatch(/Cloudflare, Inc\..*base de données D1/);
  });

  it('keeps only the cookie of the sign-in, and neither advertising nor tracking', () => {
    openPrivacy();

    const text = readSection('Cookies');
    expect(text).toContain('Un seul cookie');
    expect(text).toContain('le cookie de session');
    expect(text).toContain('Sans compte, aucun cookie.');
    expect(text).toContain('Aucune publicité, aucune mesure d’audience.');
  });

  it('says how long the data stay, and how to have an account deleted', () => {
    openPrivacy();

    expect(readSection('Hébergement et durée')).toContain(
      `disparaissent de ses sauvegardes au bout de 7${NO_BREAK_SPACE}jours`
    );
    const rights = screen.getByRole('region', { name: 'Vos droits' });
    expect(
      within(rights).getByRole('link', { name: 'contact@issoufi.fr' }).getAttribute('href')
    ).toBe('mailto:contact@issoufi.fr');
    expect(readSection('Vos droits')).toContain(
      'Pour supprimer votre compte et vos données, écrivez à contact@issoufi.fr'
    );
  });

  it('names the data controller and the address that reaches it, before the questions', () => {
    openPrivacy();

    expect(readSection('Vos droits')).toContain(
      'contact@issoufi.fr. Le responsable du traitement est Issoufi Adam, joignable à la même ' +
        'adresse pour toute question,'
    );
    expect(readSection('Vos droits')).toContain('une réclamation à la CNIL.');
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
