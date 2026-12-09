import { appendFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { OPENINGS } from './constants.js';
import { estimateRatings } from './utils/elo.js';
import { playScheduledGame } from './utils/match.js';
import { COMMAND_OPTIONS, readAnchorRatings, readMeasureOptions } from './utils/options.js';
import { runWithConcurrency } from './utils/pool.js';
import { formatReport } from './utils/report.js';
import { buildPairings, buildSchedule } from './utils/schedule.js';

// Measures the strength of levels of the computer (ADR 0017): `pnpm --filter @chess/web
// engine-strength`, with the options of `utils/options.js`. It plays the levels measured against
// each other and against the anchors, from each opening of `constants.js` with each side, with the
// engine of the site and the settings of `src/engine/levels.js`, then prints the tally of each
// pairing and the rating estimated for each measured level, anchored on the `UCI_Elo` of the
// anchors. Each game also prints a line on the error output, and goes to `--output` when given.
const { values } = parseArgs({ options: COMMAND_OPTIONS });
const options = readMeasureOptions(values);
const anchors = readAnchorRatings({ anchors: options.anchors });
const schedule = buildSchedule({
  pairings: buildPairings({ measured: options.levels, anchors: options.anchors }),
  openings: OPENINGS.slice(0, options.openings),
});

console.error(`Playing ${schedule.length} games, ${options.concurrency} at a time`);
let finishedCount = 0;
const games = await runWithConcurrency({
  items: schedule,
  concurrency: options.concurrency,
  run: async (game) => {
    const record = await playScheduledGame({ game });
    finishedCount += 1;
    console.error(
      `[${finishedCount}/${schedule.length}] ${record.white} vs ${record.black}, ` +
        `${record.opening}: ${record.whiteScore} (${record.termination}, ${record.plies} plies)`
    );
    if (options.output !== null) await appendFile(options.output, `${JSON.stringify(record)}\n`);
    return record;
  },
});

console.log(formatReport({ games, estimates: estimateRatings({ games, anchors }), anchors }));
