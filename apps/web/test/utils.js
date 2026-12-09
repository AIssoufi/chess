import {
  JPEG_FRAME_HEIGHT_OFFSET,
  JPEG_FRAME_MARKERS,
  JPEG_FRAME_SIZE_BYTES,
  JPEG_FRAME_WIDTH_OFFSET,
  JPEG_MARKER_BYTES,
} from './constants.js';

/**
 * Reads the size of a JPEG image from its first frame segment, without decoding it.
 *
 * @param {unknown} bytes The bytes of the file, as a `Buffer`.
 * @returns {{ width: number, height: number } | null} The size in pixels, or `null` for a file
 *   without a frame segment, an empty or cut file, or a value that is not a `Buffer`.
 * @example
 * jpegSize(readFileSync('og-image.jpg')); // { width: 1200, height: 630 }
 */
export function jpegSize(bytes) {
  if (!Buffer.isBuffer(bytes)) return null;

  let offset = JPEG_MARKER_BYTES;
  while (offset + JPEG_FRAME_SIZE_BYTES <= bytes.length) {
    const marker = bytes[offset + 1];
    if (JPEG_FRAME_MARKERS.includes(marker)) {
      return {
        height: bytes.readUInt16BE(offset + JPEG_FRAME_HEIGHT_OFFSET),
        width: bytes.readUInt16BE(offset + JPEG_FRAME_WIDTH_OFFSET),
      };
    }
    offset += JPEG_MARKER_BYTES + bytes.readUInt16BE(offset + JPEG_MARKER_BYTES);
  }
  return null;
}
