// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  BUNDLE_CSS_FILE,
  BUNDLE_SOURCE_FILE,
  SYNC_COMMAND,
  TOKENS_CSS_FILE,
  TOKENS_CSS_HEADER,
  TOKENS_SOURCE_FILE,
} from '../scripts/design-system/constants.js';
import { formatCss, renderDesignSystem } from '../scripts/design-system/render.js';
import {
  buildMediaRule,
  buildRule,
  buildTokensCss,
  toBoardSelector,
  toThemeSelector,
} from '../scripts/design-system/utils/css.js';
import {
  isTokenName,
  isTokenValue,
  readBoards,
  readThemes,
  readTypeDeclarations,
} from '../scripts/design-system/utils/tokens.js';
import { DEFAULT_THEME, THEME_COLORS } from '../src/design-system/theme/constants.js';

/** The reference output of tokens.json that the design system documents. */
const REFERENCE_TOKENS_CSS_FILE = new URL(
  '../../../docs/design/system/tokens.css',
  import.meta.url
);

/** A tokens.json of one value per list, its light theme listed before the default dark one. */
const SMALL_TOKENS = Object.freeze({
  color: {
    themes: [{ id: 'light' }, { id: 'dark' }],
    tokens: [{ name: 'ground', value: { dark: '#0d0f0e', light: '#f5f1e8' } }],
  },
  type: {
    families: { sans: 'Inter, system-ui, sans-serif' },
    groups: [
      {
        family: 'sans',
        styles: [
          {
            name: 'title-1',
            fontSize: '40px',
            lineHeight: 1.1,
            fontWeight: 700,
            letterSpacing: '-0.02em',
          },
          { name: 'body', fontSize: '15px', lineHeight: 1.55, fontWeight: 400 },
        ],
      },
    ],
  },
  spacing: { tokens: [{ name: 'space-1', value: '4px' }] },
  radius: { tokens: [{ name: 'radius-sm', value: '8px' }] },
  size: { tokens: [{ name: 'control-md', value: '48px' }] },
  shadow: {
    tokens: [
      { name: 'shadow-pop', value: { dark: '0 16px 40px rgba(0,0,0,0.45)', light: 'none' } },
    ],
  },
});

/** The stylesheet that `buildTokensCss` writes for `SMALL_TOKENS`, before Prettier. */
const SMALL_TOKENS_CSS = `${TOKENS_CSS_HEADER}

:root {
  --font-sans: Inter, system-ui, sans-serif;
  --space-1: 4px;
  --radius-sm: 8px;
  --control-md: 48px;
  --type-title-1: 700 40px/1.1 var(--font-sans);
  --type-title-1-letter-spacing: -0.02em;
  --type-body: 400 15px/1.55 var(--font-sans);
  --type-body-letter-spacing: normal;
}

:root,
[data-theme='dark'] {
  --ground: #0d0f0e;
  --shadow-pop: 0 16px 40px rgba(0,0,0,0.45);
}

[data-theme='light'] {
  --ground: #f5f1e8;
  --shadow-pop: none;
}

@media (prefers-color-scheme: light) {
  :root:not([data-theme]) {
    --ground: #f5f1e8;
    --shadow-pop: none;
  }
}
`;

/** The key that `readCustomProperties` gives the light theme of a light device before the app. */
const DEVICE_RULE_KEY = '@media (prefers-color-scheme: light) :root:not([data-theme])';

/**
 * Gives a copy of `SMALL_TOKENS` changed by a function, so that each test breaks it its own way.
 *
 * @param {(tokens: any) => void} change Changes the copy in place.
 * @returns {any} The changed copy.
 */
function changeTokens(change) {
  const tokens = structuredClone(SMALL_TOKENS);
  change(tokens);
  return tokens;
}

/**
 * Writes a selector list on one line, each selector after a comma and a space, so that two
 * stylesheets compare whatever their line breaks.
 *
 * @param {string} selector The selector list.
 * @returns {string} The same list, on one line.
 */
function normalizeSelector(selector) {
  return selector
    .split(',')
    .map((part) => part.trim())
    .join(', ');
}

/**
 * Writes a CSS value as tokens.json and Prettier both understand it: without spaces, with single
 * quotes and without the trailing zeros of a decimal, so that `rgba(0,0,0,0.10)` and
 * `rgba(0, 0, 0, 0.1)` compare equal.
 *
 * @param {unknown} value The value.
 * @returns {string} The value, normalized.
 */
function normalizeValue(value) {
  return String(value)
    .replace(/\s+/g, '')
    .replaceAll('"', "'")
    .replace(/(\.\d*?[1-9])0+(?!\d)/g, '$1')
    .replace(/\.0+(?!\d)/g, '');
}

/** A comment of a stylesheet. */
const COMMENT_PATTERN = /\/\*[\s\S]*?\*\//g;

/** A flat rule: its selector, then its declarations. */
const RULE_PATTERN = /([^{}]+)\{([^{}]*)\}/g;

/** An `@media` block of flat rules: its query, then its rules. */
const MEDIA_PATTERN = /@media([^{]+)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g;

/**
 * Reads the custom properties of a stylesheet of flat rules, some of them inside `@media` blocks,
 * as tokens.css is.
 *
 * @param {string} css The stylesheet.
 * @returns {Map<string, Map<string, string>>} The custom properties of each rule, with their
 *   values trimmed, by its selector on one line, after `@media <query> ` for a rule inside such a
 *   block. The rules of the `@media` blocks come first.
 */
function readCustomProperties(css) {
  const rules = new Map();
  const readRules = ({ text, prefix }) => {
    for (const [, selector, body] of text.matchAll(RULE_PATTERN)) {
      const properties = new Map();
      for (const declaration of body.split(';')) {
        const separator = declaration.indexOf(':');
        const isCustomProperty = declaration.trim().startsWith('--') && separator !== -1;
        if (!isCustomProperty) continue;
        properties.set(
          declaration.slice(0, separator).trim(),
          declaration.slice(separator + 1).trim()
        );
      }
      rules.set(`${prefix}${normalizeSelector(selector)}`, properties);
    }
  };
  const withoutComments = css.replace(COMMENT_PATTERN, '');
  const topLevel = withoutComments.replace(MEDIA_PATTERN, (_block, query, inner) => {
    readRules({ text: inner, prefix: `@media ${query.trim()} ` });
    return '';
  });
  readRules({ text: topLevel, prefix: '' });
  return rules;
}

describe('normalizeValue', () => {
  it.each([
    ['rgba(143,184,159,0.10)', 'rgba(143,184,159,0.1)'],
    ['rgba(143, 184, 159, 0.1)', 'rgba(143,184,159,0.1)'],
    ['0.08', '0.08'],
    ['1.0', '1'],
    ['10px', '10px'],
    ['"Space Grotesk", sans-serif', "'SpaceGrotesk',sans-serif"],
    [1.55, '1.55'],
  ])('writes %j as %j', (value, normalized) => {
    expect(normalizeValue(value)).toBe(normalized);
  });
});

describe('readCustomProperties', () => {
  it('reads the custom properties of each rule, by its selector on one line', () => {
    const css =
      "/* a { --x: 1; } */\n:root,\n[data-theme='dark'] {\n  --a: 1;\n  color: red;\n}\nb{--c:rgba(0, 0, 0, 0.5)}";

    const rules = readCustomProperties(css);

    expect([...rules.keys()]).toEqual([":root, [data-theme='dark']", 'b']);
    expect([...rules.get(":root, [data-theme='dark']")]).toEqual([['--a', '1']]);
    expect(rules.get('b').get('--c')).toBe('rgba(0, 0, 0, 0.5)');
  });

  it('reads the rules of an @media block after its query', () => {
    const css =
      'a{--a:1}\n@media (prefers-color-scheme: light) {\n  :root:not([x]) {\n    --b: 2;\n  }\n}';

    const rules = readCustomProperties(css);

    expect([...rules.keys()]).toEqual(['@media (prefers-color-scheme: light) :root:not([x])', 'a']);
    expect(rules.get('@media (prefers-color-scheme: light) :root:not([x])').get('--b')).toBe('2');
  });

  it('reads nothing in an empty stylesheet', () => {
    expect(readCustomProperties('').size).toBe(0);
  });
});

describe('isTokenName', () => {
  it.each(['ground', 'surface-1', 'title-1', 'board-last-light', 'a', '9'])(
    'accepts %j',
    (name) => {
      expect(isTokenName(name)).toBe(true);
    }
  );

  it.each(['', 'Ground', 'surface 1', '-a', 'a-', 'a--b', '--ground', 'a_b', 'a;b', "a'b"])(
    'refuses %j',
    (name) => {
      expect(isTokenName(name)).toBe(false);
    }
  );

  it.each([null, undefined, 1, {}, ['ground']])('refuses %j, which is not a text', (name) => {
    expect(isTokenName(name)).toBe(false);
  });
});

describe('isTokenValue', () => {
  it.each(['4px', '#0d0f0e', 0, 1.55, 700])('accepts %j', (value) => {
    expect(isTokenValue(value)).toBe(true);
  });

  it.each(['', '   ', Number.NaN, Infinity, null, undefined, {}, []])('refuses %j', (value) => {
    expect(isTokenValue(value)).toBe(false);
  });
});

describe('toThemeSelector', () => {
  it('matches the root element too for the default theme', () => {
    expect(toThemeSelector(DEFAULT_THEME)).toBe(":root,\n[data-theme='dark']");
  });

  it('matches data-theme alone for the other theme', () => {
    expect(toThemeSelector('light')).toBe("[data-theme='light']");
  });
});

describe('toBoardSelector', () => {
  it('matches the root element with data-board set to the board', () => {
    expect(toBoardSelector('wood')).toBe(":root[data-board='wood']");
  });
});

describe('readBoards', () => {
  /**
   * Gives `SMALL_TOKENS` with two board colors and the boards given.
   *
   * @param {unknown} boards The value of `color.boards`.
   */
  function withBoards(boards) {
    return changeTokens((copy) => {
      copy.color.tokens.push(
        { name: 'board-light', value: { dark: '#dcd3be', light: '#dcd3be' } },
        { name: 'board-dark', value: { dark: '#4e6e5d', light: '#4e6e5d' } }
      );
      copy.color.boards = boards;
    });
  }

  it('gives no board for a tokens.json without boards', () => {
    expect(readBoards(SMALL_TOKENS)).toEqual([]);
  });

  it('gives each board its id and its board colors, in order', () => {
    const tokens = withBoards([
      { id: 'wood', tokens: [{ name: 'board-light', value: '#e8d2a6' }] },
      {
        id: 'slate',
        tokens: [
          { name: 'board-dark', value: '#5b6b7a' },
          { name: 'board-light', value: '#d6dbe0' },
        ],
      },
    ]);

    expect(readBoards(tokens)).toEqual([
      { id: 'wood', declarations: [['--board-light', '#e8d2a6']] },
      {
        id: 'slate',
        declarations: [
          ['--board-dark', '#5b6b7a'],
          ['--board-light', '#d6dbe0'],
        ],
      },
    ]);
  });

  it('gives a board without colors an empty list', () => {
    expect(readBoards(withBoards([{ id: 'wood', tokens: [] }]))).toEqual([
      { id: 'wood', declarations: [] },
    ]);
  });

  it.each([
    ['the boards are not a list', { id: 'wood' }, 'no list at color.boards'],
    ['a board has no id', [{ tokens: [] }], 'undefined is not a valid name, in color.boards[0]'],
    ['a board has a bad id', [{ id: 'Bois', tokens: [] }], '"Bois" is not a valid name'],
    ['a board is not an object', [null], 'undefined is not a valid name, in color.boards[0]'],
    ['a board has no list of tokens', [{ id: 'wood' }], 'no list of tokens in the wood board'],
    [
      'a token has a bad name',
      [{ id: 'wood', tokens: [{ name: 'Board', value: '#fff' }] }],
      '"Board" is not a valid name, in color.boards[0].tokens[0]',
    ],
    [
      'a token is not a color of tokens.json',
      [{ id: 'wood', tokens: [{ name: 'board-wood', value: '#fff' }] }],
      'board-wood of the wood board is not a board color of color.tokens',
    ],
    [
      'a token is a color outside the board',
      [{ id: 'wood', tokens: [{ name: 'ground', value: '#fff' }] }],
      'ground of the wood board is not a board color of color.tokens',
    ],
    [
      'a token has no value',
      [{ id: 'wood', tokens: [{ name: 'board-light', value: ' ' }] }],
      'board-light (wood board) has no value',
    ],
  ])('fails when %s', (_, boards, message) => {
    expect(() => readBoards(withBoards(boards))).toThrow(`tokens.json: ${message}`);
  });

  it('fails on boards without a list of colors', () => {
    const tokens = changeTokens((copy) => {
      copy.color.tokens = undefined;
      copy.color.boards = [];
    });

    expect(() => readBoards(tokens)).toThrow('tokens.json: no list at color.tokens');
  });
});

describe('buildRule', () => {
  it('writes one custom property per line', () => {
    const declarations = [
      ['--a', '1'],
      ['--b', '2px'],
    ];

    expect(buildRule({ selector: ':root', declarations })).toBe(
      ':root {\n  --a: 1;\n  --b: 2px;\n}'
    );
  });

  it('writes an empty rule for no custom property', () => {
    expect(buildRule({ selector: ':root', declarations: [] })).toBe(':root {\n}');
  });
});

describe('readThemes', () => {
  it('lists the default theme first, whatever the order of tokens.json', () => {
    expect(readThemes(SMALL_TOKENS)).toEqual(['dark', 'light']);
  });

  it('keeps a third theme after the default one', () => {
    const tokens = changeTokens((copy) => {
      copy.color.themes.push({ id: 'sepia' });
    });

    expect(readThemes(tokens)).toEqual(['dark', 'light', 'sepia']);
  });

  it.each([
    ['light', 'dark'],
    ['dark', 'light'],
  ])('fails when tokens.json has the %s theme alone', (kept, missing) => {
    const tokens = changeTokens((copy) => {
      copy.color.themes = [{ id: kept }];
    });

    expect(() => readThemes(tokens)).toThrow(
      `tokens.json: no ${missing} theme, which the app shows`
    );
  });
});

describe('buildMediaRule', () => {
  it('indents the rule inside the @media block', () => {
    const rule = ':root {\n  --a: 1;\n}';

    expect(buildMediaRule({ query: '(prefers-color-scheme: light)', rule })).toBe(
      '@media (prefers-color-scheme: light) {\n  :root {\n    --a: 1;\n  }\n}'
    );
  });
});

describe('readTypeDeclarations', () => {
  it('gives a style with no letter spacing a normal one', () => {
    expect(readTypeDeclarations(SMALL_TOKENS)).toContainEqual([
      '--type-body-letter-spacing',
      'normal',
    ]);
  });

  it('gives nothing for a type scale with no group', () => {
    const tokens = changeTokens((copy) => {
      copy.type.groups = [];
    });

    expect(readTypeDeclarations(tokens)).toEqual([]);
  });
});

describe('buildTokensCss', () => {
  it('writes the shared custom properties, then one block per theme, the default first', () => {
    expect(buildTokensCss(SMALL_TOKENS)).toBe(SMALL_TOKENS_CSS);
  });

  it('writes one block per board last, after the theme of a light device', () => {
    const tokens = changeTokens((copy) => {
      copy.color.tokens.push({ name: 'board-light', value: { dark: '#dcd3be', light: '#dcd3be' } });
      copy.color.boards = [{ id: 'wood', tokens: [{ name: 'board-light', value: '#e8d2a6' }] }];
    });

    const css = buildTokensCss(tokens);

    expect(css.endsWith("}\n\n:root[data-board='wood'] {\n  --board-light: #e8d2a6;\n}\n")).toBe(
      true
    );
    expect(css.indexOf('@media')).toBeLessThan(css.indexOf('[data-board'));
  });

  it.each([null, undefined, 'tokens', 42, [], {}])('fails on the content %j', (tokens) => {
    expect(() => buildTokensCss(tokens)).toThrow('tokens.json: no families at type.families');
  });

  it.each([
    [
      'the families are a list',
      (copy) => (copy.type.families = []),
      'no families at type.families',
    ],
    [
      'a family has no stack',
      (copy) => (copy.type.families.sans = ' '),
      'type.families.sans has no value',
    ],
    [
      'a family has a bad name',
      (copy) => (copy.type.families['Sans Serif'] = 'serif'),
      '"Sans Serif" is not a valid name',
    ],
    ['the spacing has no list', (copy) => delete copy.spacing, 'no list at spacing.tokens'],
    ['the radii are not a list', (copy) => (copy.radius.tokens = {}), 'no list at radius.tokens'],
    [
      'a token is null',
      (copy) => (copy.size.tokens = [null]),
      'undefined is not a valid name, in size.tokens[0]',
    ],
    [
      'a token has a bad name',
      (copy) => (copy.spacing.tokens[0].name = 'Space 1'),
      '"Space 1" is not a valid name',
    ],
    [
      'a token has a blank value',
      (copy) => (copy.radius.tokens[0].value = ''),
      'radius-sm has no value',
    ],
    [
      'a color lacks its light value',
      (copy) => delete copy.color.tokens[0].value.light,
      'ground (light theme) has no value',
    ],
    [
      'a color has a single value',
      (copy) => (copy.color.tokens[0].value = '#000'),
      'ground (dark theme) has no value',
    ],
    ['the shadows have no list', (copy) => (copy.shadow = null), 'no list at shadow.tokens'],
    ['there is no theme', (copy) => (copy.color.themes = []), 'no dark theme, which the app shows'],
    [
      'a theme has a bad id',
      (copy) => (copy.color.themes[0].id = 'Light'),
      '"Light" is not a valid name',
    ],
    ['the type scale has no groups', (copy) => delete copy.type.groups, 'no list at type.groups'],
    [
      'a group names an unknown family',
      (copy) => (copy.type.groups[0].family = 'serif'),
      'type.groups[0] names no known family',
    ],
    ['a group has no styles', (copy) => delete copy.type.groups[0].styles, 'no list at styles'],
    [
      'a style has no line height',
      (copy) => delete copy.type.groups[0].styles[1].lineHeight,
      'body (lineHeight) has no value',
    ],
    [
      'a style has a line height that is not a number',
      (copy) => (copy.type.groups[0].styles[1].lineHeight = Number.NaN),
      'body (lineHeight) has no value',
    ],
    [
      'a style has no size',
      (copy) => (copy.type.groups[0].styles[1].fontSize = null),
      'body (fontSize) has no value',
    ],
    [
      'a style has no weight',
      (copy) => delete copy.type.groups[0].styles[1].fontWeight,
      'body (fontWeight) has no value',
    ],
    [
      'a style has a blank letter spacing',
      (copy) => (copy.type.groups[0].styles[0].letterSpacing = ''),
      'title-1 (letterSpacing) has no value',
    ],
  ])('fails when %s', (_case, change, message) => {
    const tokens = changeTokens(change);

    expect(() => buildTokensCss(tokens)).toThrow(`tokens.json: ${message}`);
  });
});

describe('formatCss', () => {
  it('formats a stylesheet with the Prettier config of the repository', async () => {
    const css = ':root{--a:rgba(0,0,0,0.10);font-family:"Inter"}';

    expect(await formatCss({ css, file: TOKENS_CSS_FILE })).toBe(
      ":root {\n  --a: rgba(0, 0, 0, 0.1);\n  font-family: 'Inter';\n}\n"
    );
  });
});

describe('the design system of the app', () => {
  it('holds the tokens.css that tokens.json gives', async () => {
    const { tokensCss } = await renderDesignSystem();

    const message = `tokens.css differs from tokens.json: run ${SYNC_COMMAND}`;
    expect(await readFile(TOKENS_CSS_FILE, 'utf8'), message).toBe(tokensCss);
  });

  it('holds the bundle.css of the design system, unchanged', async () => {
    const message = `bundle.css differs from docs/design/system/bundle.css: run ${SYNC_COMMAND}`;
    expect(await readFile(BUNDLE_CSS_FILE, 'utf8'), message).toBe(
      await readFile(BUNDLE_SOURCE_FILE, 'utf8')
    );
  });

  it('gives each theme every color and shadow of tokens.json, and nothing else', async () => {
    const tokens = JSON.parse(await readFile(TOKENS_SOURCE_FILE, 'utf8'));
    const rules = readCustomProperties(await readFile(TOKENS_CSS_FILE, 'utf8'));
    const themedTokens = [...tokens.color.tokens, ...tokens.shadow.tokens];

    expect(tokens.color.themes.map(({ id }) => id).sort()).toEqual(['dark', 'light']);
    for (const { id } of tokens.color.themes) {
      const properties = rules.get(normalizeSelector(toThemeSelector(id)));
      expect(properties.size, id).toBe(themedTokens.length);
      for (const { name, value } of themedTokens) {
        const label = `--${name} in the ${id} theme`;
        expect(normalizeValue(properties.get(`--${name}`)), label).toBe(normalizeValue(value[id]));
      }
    }
  });

  it('gives each board of tokens.json its colors, all of them board colors', async () => {
    const tokens = JSON.parse(await readFile(TOKENS_SOURCE_FILE, 'utf8'));
    const rules = readCustomProperties(await readFile(TOKENS_CSS_FILE, 'utf8'));

    expect(tokens.color.boards.map(({ id }) => id)).toEqual(['wood', 'slate']);
    for (const { id, tokens: colors } of tokens.color.boards) {
      const properties = rules.get(toBoardSelector(id));
      expect([...properties.keys()], id).toEqual(colors.map(({ name }) => `--${name}`));
      for (const { name, value } of colors) {
        expect(name.startsWith('board-'), name).toBe(true);
        expect(normalizeValue(properties.get(`--${name}`)), `--${name} of ${id}`).toBe(
          normalizeValue(value)
        );
      }
    }
  });

  it('gives a light device the light theme until the app sets data-theme', async () => {
    const rules = readCustomProperties(await readFile(TOKENS_CSS_FILE, 'utf8'));

    expect([...rules.get(DEVICE_RULE_KEY)]).toEqual([
      ...rules.get(normalizeSelector(toThemeSelector('light'))),
    ]);
  });

  it('gives the root element every family, spacing, radius, size and type style', async () => {
    const tokens = JSON.parse(await readFile(TOKENS_SOURCE_FILE, 'utf8'));
    const properties = readCustomProperties(await readFile(TOKENS_CSS_FILE, 'utf8')).get(':root');
    const expected = [
      ...Object.entries(tokens.type.families).map(([name, stack]) => [`--font-${name}`, stack]),
      ...[...tokens.spacing.tokens, ...tokens.radius.tokens, ...tokens.size.tokens].map(
        ({ name, value }) => [`--${name}`, value]
      ),
      ...tokens.type.groups.flatMap(({ family, styles }) =>
        styles.flatMap((style) => [
          [
            `--type-${style.name}`,
            `${style.fontWeight} ${style.fontSize}/${style.lineHeight} var(--font-${family})`,
          ],
          [`--type-${style.name}-letter-spacing`, style.letterSpacing ?? 'normal'],
        ])
      ),
    ];

    expect(properties.size).toBe(expected.length);
    for (const [name, value] of expected) {
      expect(normalizeValue(properties.get(name)), name).toBe(normalizeValue(value));
    }
  });

  it('gives the browser the ground of each theme of tokens.json as its color', async () => {
    const tokens = JSON.parse(await readFile(TOKENS_SOURCE_FILE, 'utf8'));
    const ground = tokens.color.tokens.find(({ name }) => name === 'ground');

    expect(THEME_COLORS).toEqual(ground.value);
  });

  it('holds the custom properties of the reference tokens.css, no more and no less', async () => {
    const reference = readCustomProperties(await readFile(REFERENCE_TOKENS_CSS_FILE, 'utf8'));
    const rules = readCustomProperties(await readFile(TOKENS_CSS_FILE, 'utf8'));

    expect([...rules.keys()]).toEqual([...reference.keys()]);
    for (const [selector, properties] of reference) {
      expect([...rules.get(selector).keys()], selector).toEqual([...properties.keys()]);
      for (const [name, value] of properties) {
        const label = `${name} of ${selector}`;
        expect(normalizeValue(rules.get(selector).get(name)), label).toBe(normalizeValue(value));
      }
    }
  });
});
