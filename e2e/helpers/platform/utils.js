import { FIREFOX_BROWSER_NAME, MACOS_PLATFORM } from './constants.js';

/**
 * Tells whether the tests run in Firefox on macOS, whose system fonts lay out the name of a player
 * and the captured pieces otherwise than Linux, the system of the CI: the deviation CHESS-212-E1,
 * https://github.com/AIssoufi/chess/issues/266, lists the tests it breaks.
 *
 * @param {object} params
 * @param {string} params.browserName The `browserName` of the running project.
 * @param {string} [params.platform] The system that runs the tests, `process.platform` by default.
 * @returns {boolean} `true` for Firefox on macOS only.
 * @example
 * isFirefoxOnMacOS({ browserName: 'firefox', platform: 'darwin' }); // true
 * isFirefoxOnMacOS({ browserName: 'firefox', platform: 'linux' }); // false
 */
export function isFirefoxOnMacOS({ browserName, platform = process.platform } = {}) {
  const isFirefox = browserName === FIREFOX_BROWSER_NAME;
  const isMacOS = platform === MACOS_PLATFORM;
  return isFirefox && isMacOS;
}
