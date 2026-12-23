import { expect } from '@playwright/test';
import { GAME_TITLE_TEXTS } from '../../../apps/web/src/components/GameScreen/GameTitle/constants.js';
import { ROUTE_PATHS } from '../../../apps/web/src/routes/constants.js';
import { AA_NON_TEXT_CONTRAST_RATIO, AA_TEXT_CONTRAST_RATIO } from '../contrast/constants.js';
import { getWorstContrast } from '../contrast/utils.js';
import { waitForEngine } from '../engine/utils.js';
import {
  CONTRAST_CHECKED_SELECTOR,
  CONTRAST_EXEMPT_SELECTOR,
  DEFAULT_NEXT_ELEMENT_KEY,
  FOCUS_RING,
  NEXT_ELEMENT_KEYS,
  QUOTED_FAMILY_PATTERN,
} from './constants.js';

/**
 * Reads the family that a computed `font-family` asks for first, before its fallbacks.
 *
 * @param {unknown} fontFamily A computed `font-family`, or the `family` of a `FontFace`.
 * @returns {string} The first family, without its quotes, or an empty string for an empty value
 *   or one that is not a string.
 * @example
 * readFirstFamily('"Space Grotesk", system-ui, sans-serif'); // 'Space Grotesk'
 */
export function readFirstFamily(fontFamily) {
  if (typeof fontFamily !== 'string') return '';

  const [first] = fontFamily.split(',');
  return first.trim().replace(QUOTED_FAMILY_PATTERN, '$2');
}

/**
 * Tells whether an address belongs to the same site as another: same scheme, host and port.
 *
 * @param {object} params
 * @param {unknown} params.url The address to check, such as that of a request of the page.
 * @param {string} params.siteUrl An address of the site.
 * @returns {boolean} Whether both have the same origin; `false` when one of them is not an
 *   absolute address.
 */
export function isSameOrigin({ url, siteUrl }) {
  try {
    return new URL(url).origin === new URL(siteUrl).origin;
  } catch {
    return false;
  }
}

/**
 * Reads the box of an element of the page, in CSS pixels.
 *
 * @param {import('@playwright/test').Locator} locator The element.
 * @returns {Promise<{ x: number, y: number, width: number, height: number }>} Its box.
 * @throws {Error} When the element has no box, being hidden or out of the page.
 */
export async function readBox(locator) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error(`No box for ${locator}`);
  return box;
}

/**
 * Gives the key that moves the focus to the next element of the page, links and buttons
 * included, in a browser.
 *
 * @param {string} browserName The `browserName` of the Playwright project.
 * @returns {string} The key to press: Option+Tab in WebKit, Tab elsewhere.
 */
export function getNextElementKey(browserName) {
  return NEXT_ELEMENT_KEYS[browserName] ?? DEFAULT_NEXT_ELEMENT_KEY;
}

/**
 * Reads the element that has the focus: its name, whether it shows the keyboard focus, its ring,
 * the color of `--brass-ink` and the backgrounds behind it, from `<html>` inward.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ name: string, isFocusVisible: boolean, outlineStyle: string,
 *   outlineWidth: string, outlineOffset: string, outlineColor: string, brassInk: string,
 *   layers: string[] }>} What it shows.
 */
export function readFocusedElement(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    const style = getComputedStyle(element);
    const probe = document.createElement('span');
    probe.style.color = 'var(--brass-ink)';
    document.body.append(probe);
    const brassInk = getComputedStyle(probe).color;
    probe.remove();
    const layers = [];
    for (let box = element.parentElement; box !== null; box = box.parentElement) {
      layers.unshift(getComputedStyle(box).backgroundColor);
    }
    return {
      name: element.getAttribute('aria-label') ?? element.textContent.trim(),
      isFocusVisible: element.matches(':focus-visible'),
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineOffset: style.outlineOffset,
      outlineColor: style.outlineColor,
      brassInk,
      layers,
    };
  });
}

/**
 * Reads every visible text of the page, or of a part of it, with what its legibility and its
 * layout depend on: its color, the background colors of the boxes around it, from `<html>`
 * inward, its line height and its font family, and whether the contrast check leaves it out: it
 * sits in an element of `CONTRAST_EXEMPT_SELECTOR`, unless it matches `CONTRAST_CHECKED_SELECTOR`.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} [params.rootSelector] The part of the page to read, the whole body by default.
 * @returns {Promise<{ text: string, color: string, layers: string[], lineHeight: string,
 *   fontFamily: string, isContrastExempt: boolean }[]>} The texts, in document order, none when
 *   no element matches `rootSelector`.
 */
export function readPageTexts({ page, rootSelector = 'body' }) {
  return page.evaluate(
    ({ exemptSelector, checkedSelector, root }) => {
      const texts = [];
      const rootElement = document.querySelector(root);
      if (rootElement === null) return texts;
      const walker = document.createTreeWalker(rootElement, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const element = node.parentElement;
        const range = document.createRange();
        range.selectNodeContents(node);
        const isBlank = node.textContent.trim() === '';
        const isHidden = range.getClientRects().length === 0;
        if (isBlank || isHidden) continue;

        const layers = [];
        for (let box = element; box !== null; box = box.parentElement) {
          layers.unshift(getComputedStyle(box).backgroundColor);
        }
        const { color, lineHeight, fontFamily } = getComputedStyle(element);
        const isReadByPlayers = element.matches(checkedSelector);
        const isContrastExempt = !isReadByPlayers && element.closest(exemptSelector) !== null;
        const text = node.textContent.trim();
        texts.push({ text, color, layers, lineHeight, fontFamily, isContrastExempt });
      }
      return texts;
    },
    {
      exemptSelector: CONTRAST_EXEMPT_SELECTOR,
      checkedSelector: CONTRAST_CHECKED_SELECTOR,
      root: rootSelector,
    }
  );
}

/**
 * Checks that every text reaches the WCAG AA contrast on its background, except those that WCAG
 * leaves out: the texts of a disabled control or of a picture.
 *
 * @param {object} params
 * @param {{ text: string, color: string, layers: string[], isContrastExempt: boolean }[]}
 *   params.texts The texts, as `readPageTexts` reads them.
 * @param {string} params.state What the page shows, for the message of a failure.
 */
export function expectReadableTexts({ texts, state }) {
  const checkedTexts = texts.filter(({ isContrastExempt }) => !isContrastExempt);
  expect(checkedTexts.length, state).toBeGreaterThan(0);
  for (const { text, color, layers } of checkedTexts) {
    expect(getWorstContrast({ text: color, layers }), `${text} (${state})`).toBeGreaterThanOrEqual(
      AA_TEXT_CONTRAST_RATIO
    );
  }
}

/**
 * Opens a screen of the app as a player reaches it: the game against the computer through its
 * settings, white so that the engine waits for the player, since a direct visit of its path goes
 * back to the settings (#346); any other screen by its path.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.path The path of the screen, such as `/partie/ordinateur`.
 * @returns {Promise<void>} Resolves once the address is the one of the screen, and the game is on
 *   it in place of the settings, which React may still show for a moment after the address, with
 *   its engine loaded, so that the test may leave the screen.
 */
export async function openScreen({ page, path }) {
  if (path !== ROUTE_PATHS.computerGame) {
    await page.goto(path);
    return;
  }
  await page.goto(ROUTE_PATHS.computerSettings);
  await page.getByRole('radio', { name: 'Blancs' }).click();
  await page.getByRole('button', { name: /^Commencer/ }).click();
  await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.computerGame}$`));
  await expect(page.getByRole('link', { name: GAME_TITLE_TEXTS.settings })).toBeVisible();
  await waitForEngine(page);
}

/**
 * Checks the focus ring of the focused element: shown, in the brass ink of the design system, and
 * at the 3:1 of WCAG on what lies behind it.
 *
 * @param {import('@playwright/test').Page} page The page.
 */
export async function expectBrassFocusRing(page) {
  const ring = await readFocusedElement(page);
  expect(ring.isFocusVisible, ring.name).toBe(true);
  expect(ring.outlineStyle).toBe(FOCUS_RING.style);
  expect(ring.outlineWidth).toBe(FOCUS_RING.width);
  expect(ring.outlineColor).toBe(ring.brassInk);
  expect(getWorstContrast({ text: ring.outlineColor, layers: ring.layers })).toBeGreaterThanOrEqual(
    AA_NON_TEXT_CONTRAST_RATIO
  );
}

/**
 * Reads a color token of the current theme as `getComputedStyle` writes a color, such as
 * `rgb(168, 68, 48)` or `rgba(168, 68, 48, 0.1)`, to compare it with the color of an element.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.token The custom property of the token, such as `--coral`.
 * @returns {Promise<string>} The color of the token.
 */
export function readTokenColor({ page, token }) {
  return page.evaluate((property) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${property})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
}

/**
 * Waits for the animations of the page that end, such as the slide of a move, the glow of the
 * board or the fall of a king, or for their cancellation by the next state; a pulse that repeats
 * for ever does not end, and is left out.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<void>} Resolves once every finite animation is over.
 */
export async function waitForEndOfAnimations(page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
        .map(({ finished }) => finished.catch(() => {}))
    )
  );
}

/**
 * Waits until the service worker of the site is active, which the app registers on the `load`
 * event that `page.goto` waits for. A test that leaves a page right after its load waits for it
 * first: WebKit reports the fetch of `sw.js` that a navigation cuts as an error of the page, « …
 * sw.js due to access control checks. » (#436).
 *
 * @param {import('@playwright/test').Page} page The page, loaded.
 * @returns {Promise<void>} Resolves once the registration has an active worker.
 */
export async function waitForServiceWorker(page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
}
