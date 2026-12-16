import { CAPTURE_FLIGHT } from '../apps/web/src/components/CaptureFlightLayer/constants.js';
import { BEFORE_PROMOTION } from '../apps/web/src/game/test-utils.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, openKeptGame, playBoardMoves } from './helpers/game-screen/utils.js';

/**
 * @typedef {object} CaptureCase
 * @property {string} name What the capture is.
 * @property {readonly string[]} moves The moves before it, in UCI.
 * @property {{ from: string, to: string }} move The capture.
 * @property {string} square The square of the piece taken.
 * @property {'white' | 'black'} taker The color of the player who takes it.
 * @property {string} type The type of the piece taken.
 * @property {string} [promotion] The name of the piece the pawn becomes, for a capture that
 *   promotes it.
 */

/** @type {readonly CaptureCase[]} */
const CAPTURES = Object.freeze([
  {
    name: 'white takes a pawn of black',
    moves: ['e2e4', 'd7d5'],
    move: { from: 'e4', to: 'd5' },
    square: 'd5',
    taker: 'white',
    type: 'pawn',
  },
  {
    name: 'black takes a pawn of white',
    moves: ['e2e4', 'd7d5', 'b1c3'],
    move: { from: 'd5', to: 'e4' },
    square: 'e4',
    taker: 'black',
    type: 'pawn',
  },
  {
    name: 'white takes en passant',
    moves: ['e2e4', 'a7a6', 'e4e5', 'd7d5'],
    move: { from: 'e5', to: 'd6' },
    square: 'd5',
    taker: 'white',
    type: 'pawn',
  },
  {
    name: 'a pawn of white takes a rook and becomes a queen',
    moves: BEFORE_PROMOTION,
    move: { from: 'b7', to: 'a8' },
    square: 'a8',
    taker: 'white',
    type: 'rook',
    promotion: 'Dame',
  },
]);

/** The keys of a keyframe that are no animated property. */
const KEYFRAME_TIMING_KEYS = Object.freeze(['offset', 'computedOffset', 'easing', 'composite']);

/** How far a measured box may lie from where it should be, in CSS pixels. */
const POSITION_TOLERANCE_PX = 1;

/** The layer of the game screen where the pieces taken fly. */
const FLIGHT_LAYER_SELECTOR = '.capture-flight-layer';

/**
 * Holds each piece that starts to fly, and the glyph of the reserve where it lands, at the start
 * of their animations, so that the test reads the whole flight whatever the speed of the browser.
 * It waits for the layer of the flights first, which React may render after the load of the page:
 * observing it before threw on WebKit (#479).
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<void>} Resolves once the page holds them.
 */
async function holdFlights(page) {
  await expect(page.locator(FLIGHT_LAYER_SELECTOR)).toBeAttached();
  await page.evaluate((layerSelector) => {
    window.heldFlights = [];
    window.heldLandings = [];
    new MutationObserver((records) => {
      for (const node of records.flatMap((record) => [...record.addedNodes])) {
        for (const animation of node.getAnimations()) {
          animation.pause();
          window.heldFlights.push(animation);
        }
      }
      for (const animation of document.getAnimations()) {
        if (animation.effect.target.dataset.capturedType === undefined) continue;
        animation.pause();
        window.heldLandings.push(animation);
      }
    }).observe(document.querySelector(layerSelector), { childList: true });
  }, FLIGHT_LAYER_SELECTOR);
}

/**
 * @typedef {object} PieceBox
 * @property {number} x The center, from the left of the window, in CSS pixels.
 * @property {number} y The center, from the top of the window, in CSS pixels.
 * @property {number} height The height, in CSS pixels.
 */

/**
 * @typedef {object} FlightReading
 * @property {number} flights How many pieces flew.
 * @property {string[]} properties The properties that the flight animates.
 * @property {number} duration Its duration, in milliseconds.
 * @property {string} easing Its easing.
 * @property {PieceBox} start The flying piece when it leaves.
 * @property {PieceBox} end The flying piece when it lands.
 * @property {PieceBox} from The glyph of the piece taken, on its square.
 * @property {PieceBox} to The glyph where it lands, in the reserve.
 * @property {string} takenVisibility The visibility of the glyph of the piece taken on its square.
 * @property {string[]} landingProperties The properties that the glyph of the reserve animates.
 * @property {string} landingOpacity The opacity of that glyph while the piece flies.
 */

/**
 * Reads the flight held by `holdFlights`, at its start and at its end, then lets it go on.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {CaptureCase} params.capture The capture played.
 * @returns {Promise<FlightReading>} What the flight does.
 */
function readHeldFlight({ page, capture }) {
  return page.evaluate(
    ({ square, taker, type, timingKeys }) => {
      const measure = (element) => {
        const box = element.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2, height: box.height };
      };
      const listProperties = (animation) => [
        ...new Set(
          animation.effect
            .getKeyframes()
            .flatMap(Object.keys)
            .filter((key) => !timingKeys.includes(key))
        ),
      ];
      const [flight] = window.heldFlights;
      const [landingAnimation] = window.heldLandings;
      const piece = flight.effect.target;
      const { duration } = flight.effect.getComputedTiming();
      const taken = document.querySelector(`[data-square="${square}"] [data-taken]`);
      const landing = [
        ...document.querySelectorAll(
          `.player-strip[data-color="${taker}"] [data-captured-type="${type}"]`
        ),
      ].at(-1);
      const reading = {
        flights: window.heldFlights.length,
        properties: listProperties(flight),
        duration,
        easing: flight.effect.getTiming().easing,
        start: measure(piece),
        from: measure(taken),
        to: measure(landing),
        takenVisibility: getComputedStyle(taken).visibility,
        landingProperties: landingAnimation ? listProperties(landingAnimation) : [],
        landingOpacity: getComputedStyle(landing).opacity,
      };
      flight.currentTime = duration;
      reading.end = measure(piece);
      flight.currentTime = 0;
      [...window.heldFlights, ...window.heldLandings].forEach((animation) => animation.play());
      return reading;
    },
    { ...capture, timingKeys: KEYFRAME_TIMING_KEYS }
  );
}

/**
 * Checks that a piece lies over a glyph: the same center and the same height.
 *
 * @param {object} params
 * @param {PieceBox} params.piece The flying piece.
 * @param {PieceBox} params.glyph The glyph.
 */
function expectOver({ piece, glyph }) {
  expect(Math.abs(piece.x - glyph.x)).toBeLessThan(POSITION_TOLERANCE_PX);
  expect(Math.abs(piece.y - glyph.y)).toBeLessThan(POSITION_TOLERANCE_PX);
  expect(Math.abs(piece.height - glyph.height)).toBeLessThan(POSITION_TOLERANCE_PX);
}

/**
 * Plays a capture, and chooses the new piece of a pawn that reaches its last rank.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {CaptureCase} params.capture The capture.
 */
async function playCapture({ page, capture }) {
  await playBoardMoves({ page, moves: [capture.move] });
  if (!capture.promotion) return;
  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  await press(choice.getByRole('button', { name: capture.promotion, exact: true }));
}

for (const capture of CAPTURES) {
  test(`flies the piece taken to the reserve of the player who took it: ${capture.name}`, async ({
    page,
  }) => {
    await openKeptGame({ page, moves: capture.moves });
    await holdFlights(page);

    await playCapture({ page, capture });

    await expect.poll(() => page.evaluate(() => window.heldFlights.length)).toBe(1);
    const flight = await readHeldFlight({ page, capture });
    expect(flight.flights).toBe(1);
    expect(flight.properties).toEqual(['transform']);
    expect(flight.duration).toBe(CAPTURE_FLIGHT.durationMs);
    expect(flight.easing).toBe(CAPTURE_FLIGHT.easing);
    expect(flight.takenVisibility).toBe('hidden');
    expectOver({ piece: flight.start, glyph: flight.from });
    expectOver({ piece: flight.end, glyph: flight.to });
    expect(flight.landingProperties).toEqual(['opacity']);
    expect(flight.landingOpacity).toBe('0');

    // Once landed, the flying piece goes and the glyph of the reserve shows in its place.
    await expect(page.locator('.capture-flight-layer__piece')).toHaveCount(0);
    const landing = page
      .locator(
        `.player-strip[data-color="${capture.taker}"] [data-captured-type="${capture.type}"]`
      )
      .last();
    await expect(landing).toHaveCSS('opacity', '1');
  });
}

test('lets the next move be played while the piece taken flies', async ({ page }) => {
  const [capture] = CAPTURES;
  await openKeptGame({ page, moves: capture.moves });
  await holdFlights(page);
  await playCapture({ page, capture });
  await expect.poll(() => page.evaluate(() => window.heldFlights.length)).toBe(1);

  await playBoardMoves({ page, moves: [{ from: 'g8', to: 'f6' }] });

  await expect(page.locator('.capture-flight-layer__piece')).toHaveCount(1);
  await expect(getBoardSquare({ page, square: 'f6' })).toHaveAttribute(
    'aria-label',
    /cavalier noir/
  );
});

test.describe('when the device asks for reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('fades the piece taken out on its square, and flies nothing', async ({ page }) => {
    const [capture] = CAPTURES;
    await openKeptGame({ page, moves: capture.moves });
    await holdFlights(page);

    await playCapture({ page, capture });

    const taken = getBoardSquare({ page, square: capture.square }).locator('[data-taken]');
    await expect(taken).toHaveCSS('visibility', 'visible');
    const animationNames = await taken.evaluate((element) =>
      element.getAnimations().map((animation) => animation.animationName)
    );
    expect(animationNames).toEqual(['board-fade-out']);
    expect(await page.evaluate(() => window.heldFlights.length)).toBe(0);
    await expect(page.locator('.capture-flight-layer__piece')).toHaveCount(0);
  });
});
