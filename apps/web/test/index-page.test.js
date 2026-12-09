// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import { jpegSize } from './utils.js';

/** The page of the app, whose head every route of the site serves. */
const INDEX_PAGE = readFileSync(fileURLToPath(import.meta.resolve('../index.html')), 'utf8');

/** The head of the page, parsed in a document of its own. */
const HEAD = new Window().document.createElement('template');
HEAD.innerHTML = INDEX_PAGE.match(/<head>([\s\S]*)<\/head>/)[1];

/** The address of the site, at its root. */
const SITE_URL = 'https://chess.issoufi.fr/';

/** The folder whose files a build copies to the root of the site as they are. */
const PUBLIC_DIR = fileURLToPath(import.meta.resolve('../public/'));

/** The size that social networks ask of a preview image, in pixels. */
const SOCIAL_IMAGE_SIZE = Object.freeze({ width: 1200, height: 630 });

/**
 * The title of the page, which the uptime monitor and the live check look for (#260): changing it
 * means changing them too.
 */
const PAGE_TITLE = "Jeu d'échecs";

/**
 * Reads the content of a meta tag of the head.
 *
 * @param {string} selector The attribute selector of the tag, such as `[name="description"]`.
 * @returns {string | undefined} Its content, `undefined` without such a tag.
 */
function meta(selector) {
  return HEAD.content.querySelector(`meta${selector}`)?.getAttribute('content') ?? undefined;
}

/**
 * Finds the file of the public folder that an address of the site serves.
 *
 * @param {string} href An address of the site, absolute or from its root.
 * @returns {string} The path of the file.
 */
function publicFile(href) {
  return join(PUBLIC_DIR, new URL(href, SITE_URL).pathname);
}

describe('index.html head', () => {
  it('keeps the title that the uptime monitor looks for', () => {
    expect(HEAD.content.querySelector('title').textContent).toBe(PAGE_TITLE);
  });

  it('describes the game, and its two ways of playing', () => {
    const description = meta('[name="description"]');

    expect(description).toMatch(/^Jeu d'échecs/);
    expect(description).toMatch(/à deux/);
    expect(description).toMatch(/contre l'ordinateur/);
  });

  it('names the domain as the canonical URL', () => {
    expect(HEAD.content.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(SITE_URL);
  });

  it('gives social networks a title, a description and the page URL', () => {
    expect(meta('[property="og:title"]')).toBe(PAGE_TITLE);
    expect(meta('[property="og:description"]')).toBe(meta('[name="description"]'));
    expect(meta('[property="og:url"]')).toBe(SITE_URL);
    expect(meta('[property="og:locale"]')).toBe('fr_FR');
    expect(meta('[name="twitter:card"]')).toBe('summary_large_image');
  });

  it('shows a 1200x630 preview image, at an absolute URL of the site', () => {
    const imageUrl = meta('[property="og:image"]');
    const image = readFileSync(publicFile(imageUrl));

    expect(imageUrl.startsWith(SITE_URL)).toBe(true);
    expect(jpegSize(image)).toEqual(SOCIAL_IMAGE_SIZE);
    expect(Number(meta('[property="og:image:width"]'))).toBe(SOCIAL_IMAGE_SIZE.width);
    expect(Number(meta('[property="og:image:height"]'))).toBe(SOCIAL_IMAGE_SIZE.height);
    expect(meta('[property="og:image:alt"]')).toBeTruthy();
  });

  it('links icons that the build publishes', () => {
    const icons = [
      ...HEAD.content.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]'),
    ];

    expect(icons).toHaveLength(3);
    for (const icon of icons) {
      expect(existsSync(publicFile(icon.getAttribute('href'))), icon.getAttribute('href')).toBe(
        true
      );
    }
  });

  it('puts a no-break space before the colon of a French text', () => {
    const contents = [...HEAD.content.querySelectorAll('meta[content]')].map((tag) =>
      tag.getAttribute('content')
    );

    for (const content of contents) {
      expect(content, content).not.toMatch(/[^\u00a0\u202f]:(?!\/\/)/);
    }
  });
});
