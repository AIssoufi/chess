import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { fillText } from '../../game/labels/utils.js';
import { DEFAULT_COMPUTER_LEVEL } from '../../game/levels/constants.js';
import { clearSavedComputerGame } from '../../game/saved-computer-game/storage.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle/useDocumentTitle.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../constants.js';
import { ColorField } from './ColorField/ColorField.jsx';
import { ComputerPreview } from './ComputerPreview/ComputerPreview.jsx';
import { COMPUTER_SETTINGS_TEXTS, DEFAULT_COLOR_CHOICE } from './constants.js';
import { LevelField } from './LevelField/LevelField.jsx';
import { resolvePlayerColor } from './utils.js';
import './ComputerSettings.css';

/**
 * The settings of a game against the computer, at `/ordinateur`, after the "Ordinateur" and
 * "Mobile ordinateur" artboards without their « Aides »: the level, from 1 to 8, and the color of
 * the player, then « Commencer la partie », which opens `/partie/ordinateur` with the level and the
 * color in the state of the history, chance drawn here, and forgets the game kept before. Beside the form, the starting position and
 * the card of the opponent; a phone shows the form alone, its button kept at the bottom of the
 * screen. It names its document « Réglages contre l'ordinateur », and needs a router around it.
 */
export function ComputerSettings() {
  useDocumentTitle(SCREEN_NAMES.computerSettings);
  const navigate = useNavigate();
  const [level, setLevel] = useState(DEFAULT_COMPUTER_LEVEL);
  const [colorChoice, setColorChoice] = useState(DEFAULT_COLOR_CHOICE);

  /** @param {import('react').FormEvent<HTMLFormElement>} event */
  function handleSubmit(event) {
    event.preventDefault();
    const playerColor = resolvePlayerColor({ choice: colorChoice });
    // The new game takes the place of the kept one, which the screen of the game would open.
    clearSavedComputerGame();
    navigate(ROUTE_PATHS.computerGame, { state: { level, playerColor } });
  }

  return (
    <main className="computer-settings">
      <div className="computer-settings__head">
        <Link className="computer-settings__back" to={ROUTE_PATHS.home}>
          {COMPUTER_SETTINGS_TEXTS.backHome}
        </Link>
        <h1 className="computer-settings__title">{COMPUTER_SETTINGS_TEXTS.heading}</h1>
      </div>
      <div className="computer-settings__body">
        <form className="computer-settings__form" onSubmit={handleSubmit}>
          <LevelField level={level} onLevelChange={setLevel} />
          <ColorField choice={colorChoice} onChoiceChange={setColorChoice} />
          <div className="computer-settings__actions">
            <button type="submit" className="ec-btn ec-btn--primary ec-btn--lg">
              <span className="computer-settings__wide-only">{COMPUTER_SETTINGS_TEXTS.start}</span>
              <span className="computer-settings__narrow-only">
                {fillText({
                  text: COMPUTER_SETTINGS_TEXTS.startShort,
                  values: { level: String(level) },
                })}
              </span>
            </button>
          </div>
        </form>
        <ComputerPreview level={level} />
      </div>
    </main>
  );
}
