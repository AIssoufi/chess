/** The custom property of Sheet.css that moves the sheet down while the player drags it. */
export const DRAG_OFFSET_PROPERTY = '--sheet-drag-offset';

/** The part of its height that the sheet must be dragged down by to close. */
export const DISMISS_HEIGHT_FRACTION = 0.25;

/** The least distance, in pixels, that closes a sheet, so that a short sheet never closes by chance. */
export const MIN_DISMISS_OFFSET_PX = 64;

/** How far a pointer may move, in pixels, and still press a control of the sheet rather than drag it. */
export const DRAG_SLOP_PX = 8;
