import {
  ACCOUNT_API_PATHS,
  ACCOUNT_ERROR_CODES,
  ACCOUNT_MESSAGES,
} from '../apps/web/src/account/constants.js';
import { ACCOUNT_ENTRY_TEXTS } from '../apps/web/src/App/AppShell/AppHeader/AccountEntry/constants.js';
import { THEMES } from '../apps/web/src/design-system/theme/constants.js';
import { SITE_TITLE, TITLE_SEPARATOR } from '../apps/web/src/hooks/useDocumentTitle/constants.js';
import { ROUTE_PATHS, SCREEN_NAMES, SIGN_UP_PATH } from '../apps/web/src/routes/constants.js';
import { EMAIL_CONFIRMATION_TEXTS } from '../apps/web/src/routes/Home/EmailConfirmation/constants.js';
import { NOT_FOUND_TEXTS } from '../apps/web/src/routes/NotFound/constants.js';
import { FORGOT_PASSWORD_TEXTS } from '../apps/web/src/routes/SignIn/ForgotPasswordDialog/constants.js';
import { NEW_PASSWORD_TEXTS } from '../apps/web/src/routes/SignIn/NewPasswordDialog/constants.js';
import { SIGN_IN_TEXTS } from '../apps/web/src/routes/SignIn/constants.js';
import { HEADER_SIGN_IN_NAME, MENU_BUTTON_NAME } from './helpers/account/constants.js';
import { answerAccountApi, readLastBody } from './helpers/account/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { SITE_URL } from './helpers/server/constants.js';
import {
  expectBrassFocusRing,
  expectReadableTexts,
  getNextElementKey,
  readBox,
  readPageTexts,
  readTokenColor,
} from './helpers/web/utils.js';

/** The address, the pseudo and the password that a player types. */
const PLAYER = Object.freeze({
  pseudo: 'Testeur_439',
  email: 'testeur439@exemple.fr',
  password: 'echecs2026',
});

/** The token that the link of the e-mail of a forgotten password gives the sign-in screen. */
const RESET_TOKEN = 'token-439';

/** The address of the link of that e-mail, once Better Auth has checked its token. */
const RESET_LINK_PATH = `${ROUTE_PATHS.signIn}?token=${RESET_TOKEN}`;

/** The address that the link of the confirmation e-mail leads to, once the address is confirmed. */
const CONFIRMED_LINK_PATH = '/?adresse=confirmee';

/**
 * The links of the e-mails of the accounts, as Better Auth writes them: the confirmation of an
 * address, then a new password. The Worker checks their token, then redirects to the app.
 */
const EMAIL_LINKS = Object.freeze([
  {
    name: 'confirmation',
    path: `/api/auth/verify-email?${new URLSearchParams({
      token: RESET_TOKEN,
      callbackURL: CONFIRMED_LINK_PATH,
    })}`,
  },
  {
    name: 'new password',
    path: `/api/auth/reset-password/${RESET_TOKEN}?${new URLSearchParams({
      callbackURL: ROUTE_PATHS.signIn,
    })}`,
  },
]);

/** The content type of a page, which the Worker never gives an answer of the API. */
const PAGE_CONTENT_TYPE = 'text/html';

/** How long the service worker may take to precache the app and control the page. */
const SERVICE_WORKER_TIMEOUT_MS = 30_000;

/** A text that starts with a value, which a non-breaking space or a count may follow. */
function startsWith(text) {
  return new RegExp(`^${text.replace(/[.?*+()|[\]\\^$]/g, '\\$&')}`);
}

/**
 * The windows of the layout: the "Connexion" artboard, the narrowest width of a wide screen, the
 * widest phone, the "Mobile connexion" artboard and the narrowest phone.
 */
const LAYOUT_VIEWPORTS = Object.freeze([
  { width: 1440, height: 900, isSideBySide: true },
  { width: 720, height: 900, isSideBySide: false },
  { width: 719, height: 900, isSideBySide: false },
  { width: 390, height: 844, isSideBySide: false },
  { width: 320, height: 568, isSideBySide: false },
]);

/** The windows of what must not move after a refusal: a phone and a wide screen (#533). */
const REFUSAL_VIEWPORTS = Object.freeze([
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]);

/** The answer of the API to a wrong password. */
const WRONG_PASSWORD_ANSWER = Object.freeze({
  status: 401,
  json: { code: ACCOUNT_ERROR_CODES.invalidCredentials },
});

/** The answer of the API when it fails, whatever the request. */
const SERVER_ERROR_ANSWER = Object.freeze({ status: 500, json: {} });

/** A wide window, for the tests of the keyboard and of the header of a player. */
const WIDE_VIEWPORT = Object.freeze({ width: 1280, height: 900 });

/**
 * The heights of the header of a player on a wide screen, in CSS pixels: the button of the account
 * is as high as the icon buttons, so that the header keeps the height that a visitor sees (#524).
 */
const WIDE_HEADER_HEIGHTS_PX = Object.freeze({ header: 69, menuButton: 44 });

/** The decimal digits of a height that count: Firefox measures in sixtieths of a pixel. */
const BOX_PRECISION_DIGITS = 2;

/** The "Mobile connexion" artboard, where the longest rule of a field takes two lines. */
const TWO_LINE_RULE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** A pseudo that the sign-up refuses, for its spaces, with the longest rule of the fields. */
const REFUSED_PSEUDO = 'un deux trois';

/** The warning sign of the message of an error, in CSS pixels, and its gap before the text. */
const ERROR_ICON_PX = Object.freeze({ side: 14, gap: 6 });

/** How far the centre of the warning sign may be from that of the first line, in CSS pixels. */
const ERROR_ICON_CENTRE_TOLERANCE_PX = 1;

/**
 * The "Mobile connexion" artboard, where the word of the logo, the controls and « Connexion » of a
 * visitor fill the header with the fonts of the site, and overflow it with the fallback font.
 */
const FULL_HEADER_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** The files of the fonts of the site, which the test holds back to measure the fallback font. */
const FONT_FILES = '**/*.woff2';

/** The status of `document.fonts` while a face of the page downloads. */
const FONTS_LOADING = 'loading';

/** The service worker serves the app from its cache: it would hide the requests from `route`. */
test.use({ serviceWorkers: 'block' });

/**
 * Finds the panel of the tab shown.
 *
 * @param {import('@playwright/test').Page} page The page.
 */
function getPanel(page) {
  return page.getByRole('tabpanel');
}

/**
 * Types an address and a password in the sign-in, then sends them.
 *
 * @param {import('@playwright/test').Page} page The page.
 */
async function signIn(page) {
  const panel = getPanel(page);
  await panel.getByRole('textbox', { name: SIGN_IN_TEXTS.emailLabel }).fill(PLAYER.email);
  await panel.getByLabel(SIGN_IN_TEXTS.passwordLabel, { exact: true }).fill(PLAYER.password);
  await panel.getByRole('button', { name: SIGN_IN_TEXTS.signIn }).click();
}

/**
 * Holds the requests to a path of the API until the test refuses them.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.path One of `ACCOUNT_API_PATHS`.
 * @param {{ status: number, json: object }} params.answer The refusal.
 * @returns {Promise<{ requests: import('@playwright/test').Route[], refuse: (count: number) =>
 *   Promise<void> }>} Every request received, in order, and what refuses the last of the `count`
 *   requests that the page must have sent, once it is there.
 */
async function holdRequests({ page, path, answer }) {
  const requests = [];
  await page.route(`**${path}`, (route) => {
    requests.push(route);
  });
  const refuse = async (count) => {
    await expect.poll(() => requests.length).toBe(count);
    await requests.at(-1).fulfill(answer);
  };
  return { requests, refuse };
}

/**
 * Reads the border of the focused input, which the design system colors in brass ink in place of
 * a ring.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ borderColor: string, brassInk: string }>} Its color and that of the token.
 */
function readFocusedBorder(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--brass-ink)';
    document.body.append(probe);
    const brassInk = getComputedStyle(probe).color;
    probe.remove();
    return { borderColor: getComputedStyle(document.activeElement).borderTopColor, brassInk };
  });
}

/**
 * Measures the message of an error under a field: its warning sign and each line of its text.
 *
 * @param {import('@playwright/test').Locator} note The message, icon included.
 * @returns {Promise<{ icon: { width: number, height: number, right: number, centre: number,
 *   color: string }, lines: { left: number, centre: number }[] }>} The sign and the lines, from
 *   the first one down, in CSS pixels of the window.
 */
function readErrorLayout(note) {
  return note.evaluate((element) => {
    const getCentre = ({ top, height }) => top + height / 2;
    const svg = element.querySelector('svg');
    const iconBox = svg.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(element.lastElementChild);
    return {
      icon: {
        width: iconBox.width,
        height: iconBox.height,
        right: iconBox.right,
        centre: getCentre(iconBox),
        color: getComputedStyle(svg).stroke,
      },
      lines: [...text.getClientRects()].map((line) => ({
        left: line.left,
        centre: getCentre(line),
      })),
    };
  });
}

test.describe('a visitor', () => {
  test('reaches the sign-in from the header, without the sign-in by Google or GitHub', async ({
    page,
  }) => {
    await page.goto(ROUTE_PATHS.home);

    await page.getByRole('banner').getByRole('link', { name: HEADER_SIGN_IN_NAME }).click();

    await expect(page).toHaveURL(new URL(ROUTE_PATHS.signIn, SITE_URL).href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(SIGN_IN_TEXTS.heading);
    await expect(page).toHaveTitle(`${SCREEN_NAMES.signIn}${TITLE_SEPARATOR}${SITE_TITLE}`);
    await expect(page.getByRole('tab', { selected: true })).toHaveText(SIGN_IN_TEXTS.signInTab);
    await expect(page.getByRole('button', { name: /Google|GitHub/ })).toHaveCount(0);
  });

  test('goes home without an account', async ({ page }) => {
    await page.goto(ROUTE_PATHS.signIn);

    await page.getByRole('link', { name: SIGN_IN_TEXTS.withoutAccount }).click();

    await expect(page).toHaveURL(new URL(ROUTE_PATHS.home, SITE_URL).href);
  });

  test('creates an account, then finds the home of an address to confirm', async ({ page }) => {
    const api = await answerAccountApi({ page });
    await page.goto(ROUTE_PATHS.home);
    await page
      .getByRole('main')
      .getByRole('link', { name: 'Créer un compte', exact: true })
      .click();
    await expect(page.getByRole('tab', { selected: true })).toHaveText(SIGN_IN_TEXTS.signUpTab);
    const panel = getPanel(page);

    await panel.getByRole('textbox', { name: SIGN_IN_TEXTS.pseudoLabel }).fill(PLAYER.pseudo);
    await panel.getByRole('textbox', { name: SIGN_IN_TEXTS.emailLabel }).fill(PLAYER.email);
    await panel.getByLabel(SIGN_IN_TEXTS.passwordLabel, { exact: true }).fill(PLAYER.password);
    await panel.getByRole('button', { name: SIGN_IN_TEXTS.signUp }).click();

    await expect(page).toHaveURL(new URL(ROUTE_PATHS.home, SITE_URL).href);
    const banner = page.getByRole('region', { name: EMAIL_CONFIRMATION_TEXTS.title });
    await expect(banner).toContainText(PLAYER.email);
    await expect(
      page.getByRole('banner').getByRole('button', { name: `${PLAYER.pseudo}, menu du compte` })
    ).toBeVisible();
    await expect(
      page.getByRole('main').getByRole('link', { name: /^Créer un compte/ })
    ).toHaveCount(0);
    expect(readLastBody({ state: api, path: ACCOUNT_API_PATHS.signUp })).toEqual({
      pseudo: PLAYER.pseudo,
      email: PLAYER.email,
      password: PLAYER.password,
      callbackURL: CONFIRMED_LINK_PATH,
    });

    await banner.getByRole('button', { name: EMAIL_CONFIRMATION_TEXTS.resend }).click();

    await expect(banner.getByRole('status')).toHaveText(
      startsWith(`${EMAIL_CONFIRMATION_TEXTS.resent} Nouvel envoi possible dans 60`)
    );
    await expect(
      banner.getByRole('button', { name: EMAIL_CONFIRMATION_TEXTS.resend })
    ).toBeDisabled();
    expect(readLastBody({ state: api, path: ACCOUNT_API_PATHS.sendVerificationEmail })).toEqual({
      email: PLAYER.email,
      callbackURL: CONFIRMED_LINK_PATH,
    });
  });

  test('signs in, then out from the menu of the account', async ({ page }) => {
    const api = await answerAccountApi({ page });
    await page.goto(ROUTE_PATHS.signIn);

    await signIn(page);

    await expect(page).toHaveURL(new URL(ROUTE_PATHS.home, SITE_URL).href);
    const header = page.getByRole('banner');
    await header.getByRole('button', { name: MENU_BUTTON_NAME }).click();
    const menu = page.getByRole('menu');
    await expect(menu).toContainText(api.account.email);
    await menu.getByRole('menuitem', { name: ACCOUNT_ENTRY_TEXTS.signOut }).click();

    await expect(header.getByRole('link', { name: HEADER_SIGN_IN_NAME })).toBeVisible();
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Créer un compte gratuit' })
    ).toBeVisible();
    expect(api.requests.map(({ path }) => path)).toContain(ACCOUNT_API_PATHS.signOut);
  });

  test('asks for the link of a forgotten password', async ({ page }) => {
    const api = await answerAccountApi({ page });
    await page.goto(ROUTE_PATHS.signIn);
    await getPanel(page)
      .getByRole('textbox', { name: SIGN_IN_TEXTS.emailLabel })
      .fill(PLAYER.email);

    await page.getByRole('button', { name: startsWith('Mot de passe oublié') }).click();
    await expect(page.getByRole('dialog')).toHaveAccessibleName(FORGOT_PASSWORD_TEXTS.title);
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('textbox')).toHaveValue(PLAYER.email);
    await dialog.getByRole('button', { name: FORGOT_PASSWORD_TEXTS.send }).click();

    await expect(dialog).toContainText(FORGOT_PASSWORD_TEXTS.sentTitle);
    await expect(dialog).toContainText(PLAYER.email);
    expect(readLastBody({ state: api, path: ACCOUNT_API_PATHS.requestPasswordReset })).toEqual({
      email: PLAYER.email,
      redirectTo: ROUTE_PATHS.signIn,
    });

    await dialog.getByRole('button', { name: FORGOT_PASSWORD_TEXTS.back }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('chooses a new password from the link of the e-mail, then signs in with it', async ({
    page,
  }) => {
    const api = await answerAccountApi({ page });
    await page.goto(RESET_LINK_PATH);

    const dialog = page.getByRole('dialog', { name: NEW_PASSWORD_TEXTS.title });
    await expect(page).toHaveURL(new URL(ROUTE_PATHS.signIn, SITE_URL).href);
    await dialog.getByLabel(NEW_PASSWORD_TEXTS.passwordLabel).fill(PLAYER.password);
    await dialog.getByLabel(NEW_PASSWORD_TEXTS.confirmationLabel).fill(PLAYER.password);
    await dialog.getByRole('button', { name: NEW_PASSWORD_TEXTS.save }).click();

    await expect(getPanel(page).getByRole('status')).toHaveText(SIGN_IN_TEXTS.passwordSaved);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(readLastBody({ state: api, path: ACCOUNT_API_PATHS.resetPassword })).toEqual({
      token: RESET_TOKEN,
      newPassword: PLAYER.password,
    });

    await signIn(page);
    await expect(
      page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME })
    ).toBeVisible();
  });

  test('is welcomed, signed in, by the link of the confirmation e-mail', async ({ page }) => {
    const api = await answerAccountApi({ page });
    // Better Auth starts the session as it follows the link, before the page knows of it.
    api.isSignedIn = true;

    await page.goto(CONFIRMED_LINK_PATH);

    await expect(page.getByRole('status').filter({ hasText: /^Adresse confirmée/ })).toHaveText(
      EMAIL_CONFIRMATION_TEXTS.confirmed
    );
    await expect(page).toHaveURL(new URL(ROUTE_PATHS.home, SITE_URL).href);
    await expect(
      page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME })
    ).toBeVisible();
    await expect(page.getByRole('region', { name: EMAIL_CONFIRMATION_TEXTS.title })).toHaveCount(0);
  });
});

test.describe('the links of the e-mails, once the service worker controls the site', () => {
  test.use({ serviceWorkers: 'allow' });

  for (const { name, path } of EMAIL_LINKS) {
    test(`reach the Worker with the link of ${name}, not the page of the app`, async ({ page }) => {
      await page.goto(ROUTE_PATHS.home);
      await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, {
        timeout: SERVICE_WORKER_TIMEOUT_MS,
      });
      const linkUrl = new URL(path, SITE_URL).href;
      const linkResponse = page.waitForResponse((response) => response.url() === linkUrl);

      await page.goto(path);

      // The Worker of the tests has no secret: its API answers 503 in JSON, where the site
      // redirects to the app. Either way, never the page of the app from the service worker.
      const response = await linkResponse;
      expect(response.headers()['content-type'] ?? '').not.toContain(PAGE_CONTENT_TYPE);
      await expect(page.getByText(NOT_FOUND_TEXTS.heading)).toHaveCount(0);
    });
  }
});

test.describe('after a refusal of the server', () => {
  test.use({
    refusedApiPaths: [
      ACCOUNT_API_PATHS.signIn,
      ACCOUNT_API_PATHS.sendVerificationEmail,
      ACCOUNT_API_PATHS.signOut,
    ],
  });

  for (const { width, height } of REFUSAL_VIEWPORTS) {
    test(`keeps the form in place for a double click, at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await answerAccountApi({ page });
      const signIns = await holdRequests({
        page,
        path: ACCOUNT_API_PATHS.signIn,
        answer: WRONG_PASSWORD_ANSWER,
      });
      const panel = getPanel(page);
      const banner = panel.getByRole('alert');
      const button = panel.getByRole('button', { name: SIGN_IN_TEXTS.signIn });
      const sendingButton = panel.getByRole('button', { name: SIGN_IN_TEXTS.signingIn });
      await page.goto(ROUTE_PATHS.signIn);
      await page.evaluate(() => document.fonts.ready);
      await signIn(page);
      await signIns.refuse(1);
      await expect(banner).toBeVisible();
      const refusal = await banner.textContent();
      const boxBefore = await readBox(button);

      await button.dblclick();

      await expect(sendingButton).toBeDisabled();
      expect(await readBox(sendingButton)).toEqual(boxBefore);
      await expect(banner).toHaveText(refusal);

      await signIns.refuse(2);
      await expect(button).toBeEnabled();
      expect(await readBox(button)).toEqual(boxBefore);
      await expect(banner).toHaveText(refusal);
      expect(signIns.requests).toHaveLength(2);
      await expect(page).toHaveURL(ROUTE_PATHS.signIn);
    });

    test(`keeps the home in place while « Renvoyer » fails again, at ${width}x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await answerAccountApi({ page, isSignedIn: true, account: { emailVerified: false } });
      const sendings = await holdRequests({
        page,
        path: ACCOUNT_API_PATHS.sendVerificationEmail,
        answer: SERVER_ERROR_ANSWER,
      });
      const banner = page.getByRole('region', { name: EMAIL_CONFIRMATION_TEXTS.title });
      const reason = banner.getByRole('alert');
      const button = banner.getByRole('button', { name: EMAIL_CONFIRMATION_TEXTS.resend });
      const sendingButton = banner.getByRole('button', {
        name: EMAIL_CONFIRMATION_TEXTS.resending,
      });
      const title = page.getByRole('heading', { level: 1 });
      await page.goto(ROUTE_PATHS.home);
      await page.evaluate(() => document.fonts.ready);
      await button.click();
      await sendings.refuse(1);
      await expect(reason).toHaveText(ACCOUNT_MESSAGES.server);
      const boxBefore = await readBox(title);

      await button.click();

      await expect(sendingButton).toBeDisabled();
      expect(await readBox(title)).toEqual(boxBefore);
      await expect(reason).toHaveText(ACCOUNT_MESSAGES.server);

      await sendings.refuse(2);
      await expect(button).toBeEnabled();
      expect(await readBox(title)).toEqual(boxBefore);
      await expect(reason).toHaveText(ACCOUNT_MESSAGES.server);
    });

    test(`keeps the height of the menu while the sign-out fails again, at ${width}x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await answerAccountApi({ page, isSignedIn: true });
      const signOuts = await holdRequests({
        page,
        path: ACCOUNT_API_PATHS.signOut,
        answer: SERVER_ERROR_ANSWER,
      });
      const menu = page.getByRole('menu');
      const reason = menu.getByRole('alert');
      const signOut = menu.getByRole('menuitem', { name: ACCOUNT_ENTRY_TEXTS.signOut });
      const signingOut = menu.getByRole('menuitem', { name: ACCOUNT_ENTRY_TEXTS.signingOut });
      await page.goto(ROUTE_PATHS.home);
      await page.evaluate(() => document.fonts.ready);
      await page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME }).click();
      await signOut.click();
      await signOuts.refuse(1);
      await expect(reason).toHaveText(ACCOUNT_MESSAGES.server);
      const boxBefore = await readBox(menu);

      await signOut.click();

      await expect(signingOut).toBeVisible();
      expect(await readBox(menu)).toEqual(boxBefore);
      await expect(reason).toHaveText(ACCOUNT_MESSAGES.server);

      await signOuts.refuse(2);
      await expect(signOut).toBeFocused();
      expect(await readBox(menu)).toEqual(boxBefore);
      await expect(reason).toHaveText(ACCOUNT_MESSAGES.server);
    });
  }
});

test.describe('a player signed in', () => {
  test('goes home from the sign-in screen', async ({ page }) => {
    await answerAccountApi({ page, isSignedIn: true });

    await page.goto(ROUTE_PATHS.signIn);

    await expect(page).toHaveURL(new URL(ROUTE_PATHS.home, SITE_URL).href);
    await expect(
      page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME })
    ).toBeVisible();
  });

  test.describe('on a wide screen', () => {
    test.use({ viewport: WIDE_VIEWPORT });

    test('finds a header as high as that of a visitor, around the button of the account', async ({
      page,
    }) => {
      await answerAccountApi({ page, isSignedIn: true });

      await page.goto(ROUTE_PATHS.home);

      const header = page.getByRole('banner');
      const button = await readBox(header.getByRole('button', { name: MENU_BUTTON_NAME }));
      expect(button.height).toBeCloseTo(WIDE_HEADER_HEIGHTS_PX.menuButton, BOX_PRECISION_DIGITS);
      const { height } = await readBox(header);
      expect(height).toBeCloseTo(WIDE_HEADER_HEIGHTS_PX.header, BOX_PRECISION_DIGITS);
    });
  });

  test('opens the settings from the menu of the account, which the header no longer links', async ({
    page,
  }) => {
    await answerAccountApi({ page, isSignedIn: true });
    await page.goto(ROUTE_PATHS.home);
    const header = page.getByRole('banner');

    await header.getByRole('button', { name: MENU_BUTTON_NAME }).click();
    await expect(header.getByRole('link', { name: SCREEN_NAMES.settings })).toHaveCount(0);
    await page.getByRole('menu').getByRole('menuitem', { name: SCREEN_NAMES.settings }).click();

    await expect(page).toHaveURL(new URL(ROUTE_PATHS.settings, SITE_URL).href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.settings);
  });

  test('finds on the home neither the sign-up nor the invitation of a visitor', async ({
    page,
  }) => {
    await answerAccountApi({ page, isSignedIn: true });

    await page.goto(ROUTE_PATHS.home);

    await expect(
      page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME })
    ).toBeVisible();
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: /^Créer un compte/ })).toHaveCount(0);
    await expect(main.getByRole('heading', { name: 'Choisissez votre pseudo' })).toHaveCount(0);
    await expect(page).toHaveTitle(/Jeu d'échecs/);
  });
});

for (const { width, height, isSideBySide } of LAYOUT_VIEWPORTS) {
  test.describe(`at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test('fits the width of the window, with no sideways scroll', async ({ page }) => {
      await page.goto(SIGN_UP_PATH);
      await expect(getPanel(page)).toBeVisible();

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

    test(`puts the card ${isSideBySide ? 'beside' : 'under'} the pitch`, async ({ page }) => {
      await page.goto(ROUTE_PATHS.signIn);

      const pitch = await readBox(page.locator('.sign-in-pitch'));
      const card = await readBox(page.locator('.sign-in-card'));
      if (isSideBySide) {
        expect(card.x).toBeGreaterThanOrEqual(pitch.x + pitch.width);
      } else {
        expect(card.y).toBeGreaterThanOrEqual(pitch.y + pitch.height);
      }
    });
  });
}

test.describe('while the fonts of the site download', () => {
  test.use({ viewport: FULL_HEADER_VIEWPORT });

  test('keeps the header of a visitor in the screen, the word of the logo cut instead', async ({
    page,
  }) => {
    let releaseFonts = () => {};
    const fontsHeld = new Promise((resolve) => {
      releaseFonts = resolve;
    });
    await page.route(FONT_FILES, async (route) => {
      await fontsHeld;
      await route.continue();
    });
    const readScrollWidth = () => page.evaluate(() => document.documentElement.scrollWidth);

    // Firefox holds the load event until the fonts of the page arrive.
    await page.goto(ROUTE_PATHS.settings, { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('banner').getByRole('link', { name: HEADER_SIGN_IN_NAME })
    ).toBeVisible();

    expect(await page.evaluate(() => document.fonts.status)).toBe(FONTS_LOADING);
    expect(await readScrollWidth()).toBe(FULL_HEADER_VIEWPORT.width);
    releaseFonts();
    await page.evaluate(() => document.fonts.ready);
    expect(await readScrollWidth()).toBe(FULL_HEADER_VIEWPORT.width);
  });
});

test.describe('with the keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');
  test.use({ viewport: WIDE_VIEWPORT });

  for (const theme of Object.values(THEMES)) {
    test(`goes through the sign-in in order, each stop in brass ink, in the ${theme} theme`, async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(ROUTE_PATHS.signIn);
      const panel = getPanel(page);
      const stops = [
        { locator: page.getByRole('tab', { name: SIGN_IN_TEXTS.signInTab }) },
        {
          locator: panel.getByRole('textbox', { name: SIGN_IN_TEXTS.emailLabel }),
          isInput: true,
        },
        { locator: panel.getByRole('button', { name: startsWith('Mot de passe oublié') }) },
        {
          locator: panel.getByLabel(SIGN_IN_TEXTS.passwordLabel, { exact: true }),
          isInput: true,
        },
        { locator: panel.getByRole('button', { name: SIGN_IN_TEXTS.signIn }) },
        { locator: page.getByRole('link', { name: SIGN_IN_TEXTS.withoutAccount }) },
      ];
      await page
        .getByRole('banner')
        .getByRole('link', { name: ACCOUNT_ENTRY_TEXTS.signIn })
        .focus();

      for (const { locator, isInput = false } of stops) {
        await page.keyboard.press(getNextElementKey(browserName));

        await expect(locator).toBeFocused();
        if (isInput) {
          const { borderColor, brassInk } = await readFocusedBorder(page);
          expect(borderColor).toBe(brassInk);
        } else {
          await expectBrassFocusRing(page);
        }
      }
    });
  }

  test('switches the tabs with the arrows, and keeps the tab in the address', async ({ page }) => {
    await page.goto(ROUTE_PATHS.signIn);
    await page.getByRole('tab', { name: SIGN_IN_TEXTS.signInTab }).focus();

    await page.keyboard.press('ArrowRight');

    const signUpTab = page.getByRole('tab', { name: SIGN_IN_TEXTS.signUpTab });
    await expect(signUpTab).toBeFocused();
    await expect(signUpTab).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(new URL(SIGN_UP_PATH, SITE_URL).href);
    await expectBrassFocusRing(page);
  });

  test('opens the menu of the account, moves in it and closes it', async ({ page }) => {
    await answerAccountApi({ page, isSignedIn: true });
    await page.goto(ROUTE_PATHS.home);
    const button = page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME });
    await button.focus();
    await expectBrassFocusRing(page);

    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: ACCOUNT_ENTRY_TEXTS.history })).toBeFocused();
    await expectBrassFocusRing(page);
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: SCREEN_NAMES.settings })).toBeFocused();
    await expectBrassFocusRing(page);
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: ACCOUNT_ENTRY_TEXTS.signOut })).toBeFocused();
    await expectBrassFocusRing(page);
    await page.keyboard.press('Escape');

    await expect(menu).toHaveCount(0);
    await expect(button).toBeFocused();
  });
});

for (const theme of Object.values(THEMES)) {
  test.describe(`in the ${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
    });

    test('draws the link of the sign-up to the privacy policy in brass ink, unlike the next one', async ({
      page,
    }) => {
      await page.goto(SIGN_UP_PATH);
      const links = [
        {
          link: getPanel(page).getByRole('link', { name: SIGN_IN_TEXTS.privacyLink }),
          token: '--brass-ink',
        },
        {
          link: page.getByRole('link', { name: SIGN_IN_TEXTS.withoutAccount }),
          token: '--ink-muted',
        },
      ];

      for (const { link, token } of links) {
        await expect(link).toHaveCSS('color', await readTokenColor({ page, token }));
        await expect(link).toHaveCSS('text-decoration-line', 'underline');
      }
    });

    test('keeps the border of a focused field in coral while it has an error, inside the ring', async ({
      page,
    }) => {
      await page.goto(ROUTE_PATHS.signIn);
      const panel = getPanel(page);
      const email = panel.getByRole('textbox', { name: SIGN_IN_TEXTS.emailLabel });
      await email.focus();
      await expect(email).toHaveCSS(
        'border-top-color',
        await readTokenColor({ page, token: '--brass-ink' })
      );

      await panel.getByRole('button', { name: SIGN_IN_TEXTS.signIn }).click();

      await expect(email).toBeFocused();
      await expect(email).toHaveCSS(
        'border-top-color',
        await readTokenColor({ page, token: '--coral' })
      );
      await expect(email).toHaveCSS('outline-offset', '2px');
      await expectBrassFocusRing(page);
    });

    test('starts an error with a coral warning sign, its text wrapped beside it', async ({
      page,
    }) => {
      await page.setViewportSize(TWO_LINE_RULE_VIEWPORT);
      await page.goto(SIGN_UP_PATH);
      const panel = getPanel(page);
      const pseudo = panel.getByRole('textbox', { name: SIGN_IN_TEXTS.pseudoLabel });

      await pseudo.fill(REFUSED_PSEUDO);
      await panel.getByRole('button', { name: SIGN_IN_TEXTS.signUp }).click();

      await expect(pseudo).toHaveAccessibleDescription(ACCOUNT_MESSAGES.pseudoRule);
      const { icon, lines } = await readErrorLayout(panel.locator('.ec-help--error').first());
      const [firstLine] = lines;
      expect(icon.color).toBe(await readTokenColor({ page, token: '--coral' }));
      expect(icon.width).toBeCloseTo(ERROR_ICON_PX.side, BOX_PRECISION_DIGITS);
      expect(icon.height).toBeCloseTo(ERROR_ICON_PX.side, BOX_PRECISION_DIGITS);
      expect(firstLine.left - icon.right).toBeCloseTo(ERROR_ICON_PX.gap, 1);
      expect(Math.abs(icon.centre - firstLine.centre)).toBeLessThanOrEqual(
        ERROR_ICON_CENTRE_TOLERANCE_PX
      );
      expect(lines).toHaveLength(2);
      expect(lines[1].left).toBeCloseTo(firstLine.left, 1);
    });

    test('keeps the sign-up and its errors at WCAG AA', async ({ page }) => {
      await page.goto(SIGN_UP_PATH);

      await getPanel(page).getByRole('button', { name: SIGN_IN_TEXTS.signUp }).click();

      await expect(getPanel(page).locator('.ec-help--error')).toHaveCount(3);
      expectReadableTexts({
        texts: await readPageTexts({ page, rootSelector: 'main' }),
        state: `the errors of the sign-up, ${theme} theme`,
      });
    });

    test('keeps the dialog of a forgotten password at WCAG AA', async ({ page }) => {
      await page.goto(ROUTE_PATHS.signIn);

      await page.getByRole('button', { name: startsWith('Mot de passe oublié') }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map(({ finished }) => finished))
      );

      expectReadableTexts({
        texts: await readPageTexts({ page, rootSelector: '[role="dialog"]' }),
        state: `the dialog of a forgotten password, ${theme} theme`,
      });
    });

    test('keeps the banner of the confirmation and the menu of the account at WCAG AA', async ({
      page,
    }) => {
      await answerAccountApi({ page, account: { emailVerified: false }, isSignedIn: true });
      await page.goto(ROUTE_PATHS.home);

      await page.getByRole('banner').getByRole('button', { name: MENU_BUTTON_NAME }).click();
      await expect(page.getByRole('menu')).toBeVisible();

      for (const rootSelector of ['.email-confirmation', '.app-header']) {
        expectReadableTexts({
          texts: await readPageTexts({ page, rootSelector }),
          state: `${rootSelector}, signed in, ${theme} theme`,
        });
      }
    });
  });
}
