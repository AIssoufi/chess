// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { jpegSize } from './utils.js';

/** The start of a JPEG file. */
const START_OF_IMAGE = [0xff, 0xd8];

/** An APP0 segment of 16 bytes, which holds no size, before the frame. */
const APP0_SEGMENT = [0xff, 0xe0, 0x00, 0x10, ...new Array(14).fill(0)];

/**
 * Builds a frame segment of a given size.
 *
 * @param {object} params
 * @param {number} params.marker The marker of the frame, such as `0xc0`.
 * @param {number} params.width The width of the image.
 * @param {number} params.height The height of the image.
 * @returns {number[]} The bytes of the segment, up to the width.
 */
function frameSegment({ marker, width, height }) {
  return [0xff, marker, 0x00, 0x11, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff];
}

describe('jpegSize', () => {
  it('reads the size of a baseline frame after another segment', () => {
    const bytes = Buffer.from([
      ...START_OF_IMAGE,
      ...APP0_SEGMENT,
      ...frameSegment({ marker: 0xc0, width: 1200, height: 630 }),
    ]);

    expect(jpegSize(bytes)).toEqual({ width: 1200, height: 630 });
  });

  it('reads the size of a progressive frame', () => {
    const bytes = Buffer.from([
      ...START_OF_IMAGE,
      ...frameSegment({ marker: 0xc2, width: 1, height: 65535 }),
    ]);

    expect(jpegSize(bytes)).toEqual({ width: 1, height: 65535 });
  });

  it('returns null for a file without a frame segment', () => {
    expect(jpegSize(Buffer.from([0xff, 0xd8, 0xff, 0xd9]))).toBeNull();
    expect(jpegSize(Buffer.from([...START_OF_IMAGE, ...APP0_SEGMENT]))).toBeNull();
  });

  it('returns null for a frame cut before its width', () => {
    const frame = frameSegment({ marker: 0xc0, width: 1200, height: 630 });

    expect(jpegSize(Buffer.from([...START_OF_IMAGE, ...frame.slice(0, -1)]))).toBeNull();
  });

  it('returns null for an empty file', () => {
    expect(jpegSize(Buffer.alloc(0))).toBeNull();
  });

  it.each([undefined, null, '', 'ffd8', [0xff, 0xd8], {}])('returns null for %j', (value) => {
    expect(jpegSize(value)).toBeNull();
  });
});
