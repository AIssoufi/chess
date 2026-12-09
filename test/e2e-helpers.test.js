import { createServer } from 'node:net';
import { describe, expect, it } from 'vitest';
import { GRID_TOLERANCE_PX } from '../e2e/helpers/board/constants.js';
import { areOverlapping, getGridPlace, toSides } from '../e2e/helpers/board/utils.js';
import {
  AA_TEXT_CONTRAST_RATIO,
  BLACK,
  CHANNEL_MAX,
  TRANSPARENT_BLACK,
  WHITE,
} from '../e2e/helpers/contrast/constants.js';
import {
  blendColors,
  getContrastRatio,
  getLowestPixelContrast,
  getRelativeLuminance,
  getWorstContrast,
  parseCssColor,
  readFirstColor,
  toPixelBox,
} from '../e2e/helpers/contrast/utils.js';
import { MACOS_PLATFORM } from '../e2e/helpers/platform/constants.js';
import { isFirefoxOnMacOS } from '../e2e/helpers/platform/utils.js';
import { NOT_FOUND_RESOURCE_ERROR, PREVIEW_HOST } from '../e2e/helpers/server/constants.js';
import {
  findFreePorts,
  findHeaderValue,
  findMissingHeaders,
  isNotFoundPageError,
  parseHeaderRules,
  splitHeaderLine,
} from '../e2e/helpers/server/utils.js';
import { isSameOrigin, readFirstFamily } from '../e2e/helpers/web/utils.js';

const HIGHEST_PORT = 65535;

/**
 * Opens a server on a port of the preview host and closes it again.
 *
 * @param {number} port The port.
 * @returns {Promise<void>} Resolves once the server listened and closed, rejects if the port is
 *   taken.
 */
function listenAndClose(port) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on('error', reject);
    server.listen(port, PREVIEW_HOST, () => server.close(() => resolve()));
  });
}

describe('getGridPlace', () => {
  it('puts a8 at the top left corner and h1 at the bottom right one', () => {
    expect(getGridPlace('a8')).toEqual({ column: 0, row: 0 });
    expect(getGridPlace('h1')).toEqual({ column: 7, row: 7 });
  });

  it('puts h8 at the top right corner and a1 at the bottom left one', () => {
    expect(getGridPlace('h8')).toEqual({ column: 7, row: 0 });
    expect(getGridPlace('a1')).toEqual({ column: 0, row: 7 });
  });

  it('counts the columns from the a file and the rows from the eighth rank', () => {
    expect(getGridPlace('e4')).toEqual({ column: 4, row: 4 });
  });

  it.each([
    ['an empty string', ''],
    ['a file past h', 'i1'],
    ['a rank past 8', 'a9'],
    ['rank 0', 'a0'],
    ['an uppercase file', 'A1'],
    ['a square with extra characters', 'a1 '],
    ['undefined', undefined],
    ['null', null],
    ['a number', 11],
  ])('gives null for %s', (_name, square) => {
    expect(getGridPlace(square)).toBeNull();
  });
});

describe('areOverlapping', () => {
  const box = Object.freeze({ left: 0, top: 0, right: 100, bottom: 100 });

  /**
   * Moves a copy of `box` by a number of pixels to the right and down.
   *
   * @param {object} params
   * @param {number} [params.x] How far to the right, in CSS pixels.
   * @param {number} [params.y] How far down, in CSS pixels.
   * @returns {{ left: number, top: number, right: number, bottom: number }} The moved box.
   */
  const moveBox = ({ x = 0, y = 0 }) => ({
    left: box.left + x,
    top: box.top + y,
    right: box.right + x,
    bottom: box.bottom + y,
  });

  it('finds boxes that share a corner area', () => {
    expect(areOverlapping({ first: box, second: moveBox({ x: 50, y: 50 }) })).toBe(true);
  });

  it('finds a box inside another one', () => {
    const inner = { left: 25, top: 25, right: 75, bottom: 75 };
    expect(areOverlapping({ first: box, second: inner })).toBe(true);
    expect(areOverlapping({ first: inner, second: box })).toBe(true);
  });

  it('leaves out boxes far apart', () => {
    expect(areOverlapping({ first: box, second: moveBox({ x: 200, y: 200 }) })).toBe(false);
  });

  it('leaves out boxes that touch at an edge', () => {
    expect(areOverlapping({ first: box, second: moveBox({ x: 100 }) })).toBe(false);
    expect(areOverlapping({ first: box, second: moveBox({ y: 100 }) })).toBe(false);
  });

  it('leaves out boxes that share the subpixel rounding only, and finds them just past it', () => {
    const edge = 100 - GRID_TOLERANCE_PX;
    expect(areOverlapping({ first: box, second: moveBox({ x: edge }) })).toBe(false);
    expect(areOverlapping({ first: box, second: moveBox({ x: edge - 0.5 }) })).toBe(true);
    expect(areOverlapping({ first: box, second: moveBox({ y: edge }) })).toBe(false);
    expect(areOverlapping({ first: box, second: moveBox({ y: edge - 0.5 }) })).toBe(true);
  });

  it('leaves out boxes that overlap on one axis only', () => {
    expect(areOverlapping({ first: box, second: moveBox({ x: 50, y: 200 }) })).toBe(false);
    expect(areOverlapping({ first: box, second: moveBox({ x: 200, y: 50 }) })).toBe(false);
  });

  it.each([
    ['no parameters', undefined],
    ['a missing first box', { second: box }],
    ['a missing second box', { first: box }],
    ['null boxes', { first: null, second: null }],
  ])('gives false for %s', (_name, params) => {
    expect(areOverlapping(params)).toBe(false);
  });

  it('gives false for a box whose edges are not numbers', () => {
    const broken = { left: NaN, top: NaN, right: NaN, bottom: NaN };
    expect(areOverlapping({ first: box, second: broken })).toBe(false);
  });
});

describe('toSides', () => {
  it('gives the four sides of a box', () => {
    expect(toSides({ x: 10, y: 20, width: 30, height: 40 })).toEqual({
      left: 10,
      top: 20,
      right: 40,
      bottom: 60,
    });
  });

  it('keeps a box with no size on a single point', () => {
    expect(toSides({ x: 10, y: 20, width: 0, height: 0 })).toEqual({
      left: 10,
      top: 20,
      right: 10,
      bottom: 20,
    });
  });

  it('keeps negative positions, for a node above or left of the viewport', () => {
    expect(toSides({ x: -10, y: -20, width: 30, height: 40 })).toEqual({
      left: -10,
      top: -20,
      right: 20,
      bottom: 20,
    });
  });

  it.each([
    ['null, the box of a hidden node', null],
    ['no box', undefined],
  ])('gives null for %s', (_name, box) => {
    expect(toSides(box)).toBeNull();
  });

  it('leads areOverlapping to false for a hidden node', () => {
    const shown = toSides({ x: 0, y: 0, width: 100, height: 100 });
    expect(areOverlapping({ first: shown, second: toSides(null) })).toBe(false);
  });
});

describe('findFreePorts', () => {
  it('gives a valid port that a server can listen on', async () => {
    const [port] = await findFreePorts(1);

    expect(Number.isInteger(port)).toBe(true);
    expect(port).toBeGreaterThan(0);
    expect(port).toBeLessThanOrEqual(HIGHEST_PORT);
    await expect(listenAndClose(port)).resolves.toBeUndefined();
  });

  it('gives distinct ports, each one free', async () => {
    const ports = await findFreePorts(3);

    expect(ports).toHaveLength(3);
    expect(new Set(ports).size).toBe(3);
    for (const port of ports) await expect(listenAndClose(port)).resolves.toBeUndefined();
  });

  it.each([0, -1, 1.5, Number.NaN, Infinity, '2', null, undefined])(
    'gives no port for the count %j',
    async (count) => {
      expect(await findFreePorts(count)).toEqual([]);
    }
  );
});

describe('parseHeaderRules', () => {
  it('groups the indented headers under their URL pattern', () => {
    const text = '# comment\n/a\n  X-One: 1\n\n/b/*\n  X-Two: 2\n  X-Three: 3\n';

    expect(parseHeaderRules(text)).toEqual(
      new Map([
        ['/a', ['X-One: 1']],
        ['/b/*', ['X-Two: 2', 'X-Three: 3']],
      ])
    );
  });

  it('returns no rule for an empty file or a file of comments', () => {
    expect(parseHeaderRules('')).toEqual(new Map());
    expect(parseHeaderRules('# only a comment\n\n')).toEqual(new Map());
    expect(parseHeaderRules('   \n\t\n')).toEqual(new Map());
  });

  it('skips indented comments and reads CRLF line endings', () => {
    const text = '/a\r\n  # an indented comment\r\n  X-One: 1\r\n';

    expect(parseHeaderRules(text)).toEqual(new Map([['/a', ['X-One: 1']]]));
  });

  it('ignores headers that come before any URL pattern', () => {
    expect(parseHeaderRules('  X-Orphan: 1\n/a\n  X-One: 1')).toEqual(
      new Map([['/a', ['X-One: 1']]])
    );
  });

  it('keeps the headers of every block of a repeated pattern', () => {
    const text = '/a\n  X-One: 1\n/b\n  X-Two: 2\n/a\n  X-Three: 3\n';

    expect(parseHeaderRules(text)).toEqual(
      new Map([
        ['/a', ['X-One: 1', 'X-Three: 3']],
        ['/b', ['X-Two: 2']],
      ])
    );
  });
});

describe('findHeaderValue', () => {
  const headers = ['X-One: 1', "Content-Security-Policy:  default-src 'self' ", 'X-One: 2'];

  it('gives the trimmed value of the header, whatever the case of its name', () => {
    expect(findHeaderValue({ headers, name: 'Content-Security-Policy' })).toBe(
      "default-src 'self'"
    );
    expect(findHeaderValue({ headers, name: 'content-security-policy' })).toBe(
      "default-src 'self'"
    );
  });

  it('gives the value of the first line that sets the header', () => {
    expect(findHeaderValue({ headers, name: 'X-One' })).toBe('1');
  });

  it('does not take a header whose name only starts with the name', () => {
    expect(findHeaderValue({ headers: ['X-One-More: 3'], name: 'X-One' })).toBeNull();
  });

  it('gives null for a header that no line sets', () => {
    expect(findHeaderValue({ headers, name: 'X-Missing' })).toBeNull();
    expect(findHeaderValue({ headers: [], name: 'X-One' })).toBeNull();
  });

  it.each([
    ['missing header lines', { name: 'X-One' }],
    ['null header lines', { headers: null, name: 'X-One' }],
    ['header lines that are not a list', { headers: 'X-One: 1', name: 'X-One' }],
    ['an empty name', { headers, name: '' }],
    ['a missing name', { headers }],
    ['a name that is not a string', { headers, name: 1 }],
  ])('gives null for %s', (_case, params) => {
    expect(findHeaderValue(params)).toBeNull();
  });
});

describe('splitHeaderLine', () => {
  it('splits a line into its trimmed name and value', () => {
    expect(splitHeaderLine('  X-Content-Type-Options:   nosniff ')).toEqual({
      name: 'X-Content-Type-Options',
      value: 'nosniff',
    });
  });

  it('splits at the first colon only, so a value keeps its own colons', () => {
    expect(splitHeaderLine('Content-Security-Policy: img-src https://a.test:8080')).toEqual({
      name: 'Content-Security-Policy',
      value: 'img-src https://a.test:8080',
    });
  });

  it('gives an empty value to a header without one', () => {
    expect(splitHeaderLine('X-Empty:')).toEqual({ name: 'X-Empty', value: '' });
  });

  it.each([
    ['a line without a colon', 'X-One 1'],
    ['a line without a name', ': 1'],
    ['a line of spaces before the colon', '   : 1'],
    ['an empty line', ''],
    ['null', null],
    ['undefined', undefined],
    ['a number', 1],
  ])('gives null for %s', (_case, line) => {
    expect(splitHeaderLine(line)).toBeNull();
  });
});

describe('findMissingHeaders', () => {
  const lines = ['X-Content-Type-Options: nosniff', 'Referrer-Policy: same-origin'];

  it('finds none when the response carries every header with its value', () => {
    const headers = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' };

    expect(findMissingHeaders({ headers, lines })).toEqual([]);
  });

  it('lists a header that the response leaves out', () => {
    expect(findMissingHeaders({ headers: { 'x-content-type-options': 'nosniff' }, lines })).toEqual(
      ['Referrer-Policy: same-origin']
    );
  });

  it('lists a header that the response sends with another value', () => {
    const headers = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };

    expect(findMissingHeaders({ headers, lines })).toEqual(['Referrer-Policy: same-origin']);
  });

  it('does not take a value that only holds the expected one', () => {
    const headers = {
      'x-content-type-options': 'nosniff, nosniff',
      'referrer-policy': 'same-origin',
    };

    expect(findMissingHeaders({ headers, lines })).toEqual(['X-Content-Type-Options: nosniff']);
  });

  it('lists a line that is not a header, which no response can carry', () => {
    expect(findMissingHeaders({ headers: {}, lines: ['not a header'] })).toEqual(['not a header']);
  });

  it.each([
    ['missing headers', { lines }],
    ['null headers', { headers: null, lines }],
  ])('lists every line for %s', (_case, params) => {
    expect(findMissingHeaders(params)).toEqual(lines);
  });

  it.each([
    ['no lines', { headers: {} }],
    ['empty lines', { headers: {}, lines: [] }],
    ['lines that are not a list', { headers: {}, lines: 'X-One: 1' }],
    ['null lines', { headers: {}, lines: null }],
  ])('finds none for %s', (_case, params) => {
    expect(findMissingHeaders(params)).toEqual([]);
  });
});

describe('isNotFoundPageError', () => {
  const unknownPage = 'http://127.0.0.1:4173/salon';
  const notFoundPages = new Set([unknownPage]);

  it('takes the 404 that the browser logs for a page the site answered with 404', () => {
    expect(
      isNotFoundPageError({ text: NOT_FOUND_RESOURCE_ERROR, url: unknownPage, notFoundPages })
    ).toBe(true);
    expect(
      isNotFoundPageError({
        text: NOT_FOUND_RESOURCE_ERROR,
        url: unknownPage,
        notFoundPages: [unknownPage],
      })
    ).toBe(true);
  });

  it('keeps the 404 of another resource, such as a missing script', () => {
    const url = 'http://127.0.0.1:4173/assets/missing.js';

    expect(isNotFoundPageError({ text: NOT_FOUND_RESOURCE_ERROR, url, notFoundPages })).toBe(false);
  });

  it.each([
    ['another status', 'Failed to load resource: the server responded with a status of 500 ()'],
    ['a violation of the policy', 'Refused to apply inline style because it violates…'],
    ['an empty text', ''],
    ['a text that is not a string', 404],
    ['no text', undefined],
  ])('keeps %s on the page of an unknown path', (_case, text) => {
    expect(isNotFoundPageError({ text, url: unknownPage, notFoundPages })).toBe(false);
  });

  it.each([
    ['no pages', undefined],
    ['null pages', null],
    ['an empty list', []],
  ])('keeps the 404 of a page with %s answered 404', (_case, pages) => {
    expect(
      isNotFoundPageError({
        text: NOT_FOUND_RESOURCE_ERROR,
        url: unknownPage,
        notFoundPages: pages,
      })
    ).toBe(false);
  });

  it('keeps an error without an address', () => {
    expect(
      isNotFoundPageError({ text: NOT_FOUND_RESOURCE_ERROR, url: undefined, notFoundPages })
    ).toBe(false);
  });
});

describe('parseCssColor', () => {
  it('reads an opaque rgb() color', () => {
    expect(parseCssColor('rgb(0, 0, 0)')).toEqual({ red: 0, green: 0, blue: 0, alpha: 1 });
  });

  it('reads the alpha of an rgba() color', () => {
    expect(parseCssColor('rgba(255, 255, 255, 0.5)')).toEqual({
      red: 255,
      green: 255,
      blue: 255,
      alpha: 0.5,
    });
  });

  it('reads the space separated syntax, and a fully transparent color', () => {
    expect(parseCssColor('rgb(255 152 0 / 0.25)')).toEqual({
      red: 255,
      green: 152,
      blue: 0,
      alpha: 0.25,
    });
    expect(parseCssColor('rgba(0, 0, 0, 0)')).toEqual({ red: 0, green: 0, blue: 0, alpha: 0 });
  });

  it('ignores the spaces around the color', () => {
    expect(parseCssColor('  rgb(1, 2, 3) ')).toEqual({ red: 1, green: 2, blue: 3, alpha: 1 });
  });

  it('keeps a channel of 255 and an alpha of 1', () => {
    expect(parseCssColor('rgba(255, 255, 255, 1)')).toEqual(WHITE);
  });

  it.each([
    ['a channel over 255', 'rgb(256, 0, 0)'],
    ['an alpha over 1', 'rgba(0, 0, 0, 1.01)'],
    ['a negative channel', 'rgb(-1, 0, 0)'],
    ['a channel that is not a number', 'rgb(1.2.3, 0, 0)'],
    ['a missing channel', 'rgb(0, 0)'],
    ['a percent alpha', 'rgb(0 0 0 / 50%)'],
    ['a color keyword', 'transparent'],
    ['a hex color', '#ffffff'],
    ['another color function', 'hsl(0, 0%, 0%)'],
    ['an empty string', ''],
    ['a string of spaces', '   '],
    ['null', null],
    ['undefined', undefined],
    ['a number', 42],
  ])('gives null for %s', (_case, text) => {
    expect(parseCssColor(text)).toBeNull();
  });
});

describe('readFirstColor', () => {
  it('reads the color of a single shadow', () => {
    expect(readFirstColor('rgb(0, 0, 0) 0px 0px 0px 8.5px inset')).toBe('rgb(0, 0, 0)');
  });

  it('reads the first color of two shadows', () => {
    expect(
      readFirstColor(
        'rgb(255, 255, 255) 0px 0px 0px 5px inset, rgb(0, 0, 0) 0px 0px 0px 8.5px inset'
      )
    ).toBe('rgb(255, 255, 255)');
  });

  it('reads the translucent color of the first stop of a gradient', () => {
    expect(
      readFirstColor('linear-gradient(135deg, rgba(0, 0, 0, 0.5) 20%, rgba(0, 0, 0, 0) 20%)')
    ).toBe('rgba(0, 0, 0, 0.5)');
  });

  it.each([
    ['no shadow', 'none'],
    ['an empty string', ''],
    ['a hex color', '#000000 0px 0px 0px 8px inset'],
    ['null', null],
    ['undefined', undefined],
    ['a number', 42],
    ['an object', { toString: () => 'rgb(0, 0, 0)' }],
  ])('gives an empty string for %s', (_case, value) => {
    expect(readFirstColor(value)).toBe('');
  });
});

describe('blendColors', () => {
  const halfWhite = { ...WHITE, alpha: 0.5 };

  it('keeps an opaque color on top', () => {
    expect(blendColors({ top: WHITE, bottom: BLACK })).toEqual(WHITE);
  });

  it('keeps the bottom color under a transparent one', () => {
    expect(blendColors({ top: { ...WHITE, alpha: 0 }, bottom: BLACK })).toEqual(BLACK);
  });

  it('mixes a translucent color with the opaque one under it', () => {
    expect(blendColors({ top: halfWhite, bottom: BLACK })).toEqual({
      red: 127.5,
      green: 127.5,
      blue: 127.5,
      alpha: 1,
    });
  });

  it('keeps a translucent color over a transparent one', () => {
    expect(blendColors({ top: halfWhite, bottom: TRANSPARENT_BLACK })).toEqual(halfWhite);
  });

  it('gives transparent black for two transparent colors', () => {
    const transparent = { red: 10, green: 20, blue: 30, alpha: 0 };
    expect(blendColors({ top: transparent, bottom: transparent })).toEqual(TRANSPARENT_BLACK);
  });
});

describe('getRelativeLuminance', () => {
  it('gives 0 for black and 1 for white', () => {
    expect(getRelativeLuminance(BLACK)).toBe(0);
    expect(getRelativeLuminance(WHITE)).toBeCloseTo(1, 10);
  });

  it('uses the linear part of sRGB up to its threshold, and the curve above it', () => {
    expect(getRelativeLuminance({ red: 10, green: 10, blue: 10 })).toBeCloseTo(0.003035, 6);
    expect(getRelativeLuminance({ red: 11, green: 11, blue: 11 })).toBeCloseTo(0.003347, 6);
  });
});

describe('getContrastRatio', () => {
  it('gives 21 for black on white, in either order', () => {
    expect(getContrastRatio({ foreground: BLACK, background: WHITE })).toBeCloseTo(21, 10);
    expect(getContrastRatio({ foreground: WHITE, background: BLACK })).toBeCloseTo(21, 10);
  });

  it('gives 1 for the same color', () => {
    expect(getContrastRatio({ foreground: WHITE, background: WHITE })).toBe(1);
  });

  it('gives the ratio of black on the orange of the buttons', () => {
    const orange = { red: 255, green: 152, blue: 0, alpha: 1 };
    expect(getContrastRatio({ foreground: BLACK, background: orange })).toBeCloseTo(9.74, 2);
  });

  it('paints a translucent text over its background first', () => {
    expect(getContrastRatio({ foreground: TRANSPARENT_BLACK, background: WHITE })).toBe(1);
  });
});

describe('getWorstContrast', () => {
  const text = 'rgb(0, 0, 0)';

  it('gives the contrast over a black photo under a half white card', () => {
    const ratio = getWorstContrast({ text, layers: ['rgba(255, 255, 255, 0.5)'] });
    expect(ratio).toBeCloseTo(5.28, 2);
    expect(ratio).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST_RATIO);
  });

  it('finds the card of #150, 32% white, under WCAG AA', () => {
    const ratio = getWorstContrast({ text, layers: ['rgba(255, 255, 255, 0.32)'] });
    expect(ratio).toBeCloseTo(2.67, 2);
  });

  it('takes the lighter photo for a light text', () => {
    const ratio = getWorstContrast({ text: 'rgb(255, 255, 255)', layers: ['rgba(0, 0, 0, 0.5)'] });
    expect(ratio).toBeCloseTo(3.98, 2);
  });

  it('paints the layers from the outermost, so an opaque inner box hides the outer ones', () => {
    const layers = ['rgb(0, 0, 0)', 'rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'];
    expect(getWorstContrast({ text, layers })).toBeCloseTo(21, 10);
  });

  it.each([
    ['no layers', []],
    ['missing layers', undefined],
    ['layers that are not a list', 'rgb(255, 255, 255)'],
  ])('gives 1 for %s, a text right on the photo', (_case, layers) => {
    expect(getWorstContrast({ text, layers })).toBe(1);
  });

  it.each([
    ['text color', { text: 'transparent', layers: [] }],
    ['layer', { text, layers: ['rgb(0, 0, 0)', '#fff'] }],
  ])('throws on an unreadable %s', (_case, params) => {
    expect(() => getWorstContrast(params)).toThrow('Unreadable CSS color');
  });
});

describe('toPixelBox', () => {
  const screenshot = { width: 390, height: 800 };

  it('keeps the whole pixels inside a box', () => {
    const rect = { x: 10.5, y: 20.2, width: 20, height: 10 };
    expect(toPixelBox({ rect, ...screenshot })).toEqual({ x: 11, y: 21, width: 19, height: 9 });
  });

  it('keeps a box on whole pixels as it is', () => {
    const rect = { x: 0, y: 0, width: 390, height: 800 };
    expect(toPixelBox({ rect, ...screenshot })).toEqual(rect);
  });

  it('clips a box that crosses the edges of the screenshot', () => {
    const rect = { x: -5, y: 795, width: 400, height: 20 };
    expect(toPixelBox({ rect, ...screenshot })).toEqual({ x: 0, y: 795, width: 390, height: 5 });
  });

  it.each([
    ['narrower than a pixel', { x: 10.2, y: 0, width: 0.6, height: 10 }],
    ['empty', { x: 10, y: 10, width: 0, height: 10 }],
    ['right of the screenshot', { x: 390, y: 0, width: 10, height: 10 }],
    ['above the screenshot', { x: 0, y: -10, width: 10, height: 10 }],
    ['with a negative width', { x: 10, y: 0, width: -5, height: 10 }],
  ])('gives null for a box %s', (_case, rect) => {
    expect(toPixelBox({ rect, ...screenshot })).toBeNull();
  });

  it.each([
    ['a missing box', { ...screenshot }],
    ['a box with a missing side', { rect: { x: 0, y: 0, width: 10 }, ...screenshot }],
    ['a NaN position', { rect: { x: NaN, y: 0, width: 10, height: 10 }, ...screenshot }],
    [
      'a width that is a string',
      { rect: { x: 0, y: 0, width: 10, height: 10 }, width: '390', height: 800 },
    ],
    [
      'an infinite height',
      { rect: { x: 0, y: 0, width: 10, height: 10 }, width: 390, height: Infinity },
    ],
  ])('gives null for %s', (_case, params) => {
    expect(toPixelBox(params)).toBeNull();
  });
});

describe('getLowestPixelContrast', () => {
  const GREY = 119;

  it('gives the contrast over the pixel closest to the color', () => {
    const pixels = [0, 0, 0, CHANNEL_MAX, GREY, GREY, GREY, CHANNEL_MAX];
    const grey = { red: GREY, green: GREY, blue: GREY, alpha: 1 };
    const ratio = getLowestPixelContrast({ foreground: WHITE, pixels });
    expect(ratio).toBe(getContrastRatio({ foreground: WHITE, background: grey }));
    expect(ratio).toBeLessThan(AA_TEXT_CONTRAST_RATIO);
  });

  it('reads the pixels of a canvas image', () => {
    const pixels = new Uint8ClampedArray([CHANNEL_MAX, CHANNEL_MAX, CHANNEL_MAX, CHANNEL_MAX]);
    expect(getLowestPixelContrast({ foreground: BLACK, pixels })).toBeCloseTo(21, 10);
  });

  it('reads every pixel as opaque, as a screenshot is', () => {
    const pixels = [0, 0, 0, 0];
    expect(getLowestPixelContrast({ foreground: WHITE, pixels })).toBeCloseTo(21, 10);
  });

  it('paints a translucent color over each pixel first', () => {
    const pixels = [0, 0, 0, CHANNEL_MAX];
    expect(getLowestPixelContrast({ foreground: TRANSPARENT_BLACK, pixels })).toBe(1);
  });

  it('leaves out the values of an incomplete last pixel', () => {
    const pixels = [0, 0, 0, CHANNEL_MAX, CHANNEL_MAX, CHANNEL_MAX];
    expect(getLowestPixelContrast({ foreground: WHITE, pixels })).toBeCloseTo(21, 10);
  });

  it.each([
    ['no pixels', []],
    ['an incomplete pixel', [0, 0, 0]],
    ['missing pixels', undefined],
    ['null pixels', null],
    ['a length that is not a number', { length: 'four' }],
  ])('gives null for %s', (_case, pixels) => {
    expect(getLowestPixelContrast({ foreground: WHITE, pixels })).toBeNull();
  });

  it.each([
    ['a missing color', undefined],
    ['a null color', null],
    ['a color that is a string', '#fff'],
  ])('gives null for %s', (_case, foreground) => {
    expect(getLowestPixelContrast({ foreground, pixels: [0, 0, 0, CHANNEL_MAX] })).toBeNull();
  });
});

describe('isFirefoxOnMacOS', () => {
  it('is true for Firefox on macOS', () => {
    expect(isFirefoxOnMacOS({ browserName: 'firefox', platform: 'darwin' })).toBe(true);
  });

  it.each([
    ['Firefox on Linux', { browserName: 'firefox', platform: 'linux' }],
    ['Firefox on Windows', { browserName: 'firefox', platform: 'win32' }],
    ['Chromium on macOS', { browserName: 'chromium', platform: 'darwin' }],
    ['WebKit on macOS', { browserName: 'webkit', platform: 'darwin' }],
    ['a browser name in capitals', { browserName: 'Firefox', platform: 'darwin' }],
    ['an empty browser name', { browserName: '', platform: 'darwin' }],
    ['a missing browser name', { platform: 'darwin' }],
    ['a null browser name', { browserName: null, platform: 'darwin' }],
    ['an empty platform', { browserName: 'firefox', platform: '' }],
    ['a null platform', { browserName: 'firefox', platform: null }],
  ])('is false for %s', (_case, params) => {
    expect(isFirefoxOnMacOS(params)).toBe(false);
  });

  it('reads the platform of the running process by default', () => {
    const isMacOS = process.platform === MACOS_PLATFORM;
    expect(isFirefoxOnMacOS({ browserName: 'firefox' })).toBe(isMacOS);
  });

  it('is false without parameters', () => {
    expect(isFirefoxOnMacOS()).toBe(false);
  });
});

describe('readFirstFamily', () => {
  it.each([
    ['"Space Grotesk", system-ui, sans-serif', 'Space Grotesk'],
    ["'JetBrains Mono', ui-monospace, monospace", 'JetBrains Mono'],
    ['Inter, system-ui, sans-serif', 'Inter'],
    ['  Inter  ', 'Inter'],
    ['"Space Grotesk"', 'Space Grotesk'],
    ['sans-serif', 'sans-serif'],
  ])('reads the first family of %j', (fontFamily, family) => {
    expect(readFirstFamily(fontFamily)).toBe(family);
  });

  it('keeps a quote that does not close the name', () => {
    expect(readFirstFamily('"Inter')).toBe('"Inter');
  });

  it.each(['', null, undefined, 42, ['Inter']])('gives an empty family for %j', (fontFamily) => {
    expect(readFirstFamily(fontFamily)).toBe('');
  });
});

describe('isSameOrigin', () => {
  const siteUrl = 'http://127.0.0.1:4173/';

  it.each([
    'http://127.0.0.1:4173/',
    'http://127.0.0.1:4173/assets/inter-latin-wght-normal-Dx4kXJAl.woff2',
    'http://127.0.0.1:4173/partie/locale?x=1#y',
  ])('is true for %s', (url) => {
    expect(isSameOrigin({ url, siteUrl })).toBe(true);
  });

  it.each([
    'http://127.0.0.1:4174/',
    'https://127.0.0.1:4173/',
    'http://localhost:4173/',
    'https://fonts.gstatic.com/s/inter.woff2',
    'data:font/woff2;base64,AAAA',
  ])('is false for %s', (url) => {
    expect(isSameOrigin({ url, siteUrl })).toBe(false);
  });

  it.each(['/assets/x.woff2', '', null, undefined, 42])(
    'is false for %j, which is not an absolute address',
    (url) => {
      expect(isSameOrigin({ url, siteUrl })).toBe(false);
    }
  );

  it('is false for a site address that is not absolute', () => {
    expect(isSameOrigin({ url: siteUrl, siteUrl: '/' })).toBe(false);
  });
});
