/**
 * The paths of the icons of the game actions, on a grid of 24, as the "Partie locale" and "Mobile
 * partie" artboards draw them: the list of the moves, and two opposite arrows that turn the board.
 */
export const GAME_ICON_PATHS = Object.freeze({
  moves: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  flip: 'M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4',
});

/** The side of an icon, in pixels, as the button of the side panel draws it. */
export const DEFAULT_GAME_ICON_SIZE_PX = 20;
