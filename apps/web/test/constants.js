/** The markers of the JPEG frame segments that hold the size of the image: baseline, progressive. */
export const JPEG_FRAME_MARKERS = Object.freeze([0xc0, 0xc2]);

/** The bytes of a JPEG marker, and of the length that follows it. */
export const JPEG_MARKER_BYTES = 2;

/** Where the height of the image sits from the start of a frame segment. */
export const JPEG_FRAME_HEIGHT_OFFSET = 5;

/** Where the width of the image sits from the start of a frame segment. */
export const JPEG_FRAME_WIDTH_OFFSET = 7;

/** The bytes of a frame segment that the size reading needs, up to the end of the width. */
export const JPEG_FRAME_SIZE_BYTES = 9;
