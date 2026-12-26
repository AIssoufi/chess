import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameId, isGameId } from './utils.js';

const VERSION_4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Makes every random byte the same one. */
function drawBytes(byte) {
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((bytes) => bytes.fill(byte));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createGameId', () => {
  it('draws a UUID of version 4 in lowercase, another one each time', () => {
    const ids = Array.from({ length: 50 }, createGameId);

    for (const id of ids) expect(id).toMatch(VERSION_4_PATTERN);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([
    [0x00, '00000000-0000-4000-8000-000000000000'],
    [0xff, 'ffffffff-ffff-4fff-bfff-ffffffffffff'],
    [0x0a, '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a'],
  ])('keeps every digit of the byte %i, its leading zero included', (byte, id) => {
    drawBytes(byte);

    expect(createGameId()).toBe(id);
  });
});

describe('isGameId', () => {
  it('knows the ids that createGameId draws', () => {
    expect(isGameId(createGameId())).toBe(true);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['a number', 42],
    ['an empty text', ''],
    ['uppercase letters', '3F0C8A52-6D1B-4E7F-9A34-0B5D2C7E8F16'],
    ['a digit too few', '3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f1'],
    ['a text around it', ' 3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f16'],
    ['a list that holds one', ['3f0c8a52-6d1b-4e7f-9a34-0b5d2c7e8f16']],
  ])('refuses %s', (_, value) => {
    expect(isGameId(value)).toBe(false);
  });
});
