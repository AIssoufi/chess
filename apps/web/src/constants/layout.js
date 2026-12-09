/**
 * The media query of a phone held sideways: a window wider than high, 500 px high at most, such
 * as 568x320 or 844x390. The game screens take a layout of their own there, without the header,
 * so that the whole board fits the height of the screen (deviation #391); the other screens keep
 * their layout and scroll.
 */
export const LANDSCAPE_PHONE_QUERY = '(orientation: landscape) and (max-height: 500px)';

/**
 * The media query of the layout of a phone, under the 720 px of the mobile artboards: the game
 * screens take their phone layout, and the dialogs become sheets.
 */
export const PHONE_LAYOUT_QUERY = '(width < 720px)';
