import { describe, expect, it } from 'vitest';
import { PARTICLE_SHAPES } from '../constants.js';
import { linear } from './easing.js';
import { getParticleFrame, isParticleOver } from './frames.js';

/** A shard that flies 100 px right and 40 px down over 1 s, from 2 s on. */
const SHARD = Object.freeze({
  shape: PARTICLE_SHAPES.rectangle,
  color: '#e3b448',
  startMs: 2000,
  durationMs: 1000,
  easing: linear,
  from: Object.freeze({ x: 10, y: 20 }),
  to: Object.freeze({ x: 110, y: 60 }),
  width: 6,
  height: 6,
  cornerRadius: 2,
  lineWidth: 0,
  scale: Object.freeze([1, 0.2]),
  opacity: Object.freeze([1, 0]),
  rotation: Object.freeze([0, Math.PI]),
});

describe('getParticleFrame', () => {
  it('shows the particle where it starts at its start', () => {
    expect(getParticleFrame({ particle: SHARD, nowMs: 2000 })).toEqual({
      x: 10,
      y: 20,
      scale: 1,
      opacity: 1,
      rotation: 0,
    });
  });

  it('moves it along its easing', () => {
    const frame = getParticleFrame({ particle: SHARD, nowMs: 2500 });

    expect(frame.x).toBeCloseTo(60);
    expect(frame.y).toBeCloseTo(40);
    expect(frame.scale).toBeCloseTo(0.6);
    expect(frame.opacity).toBeCloseTo(0.5);
    expect(frame.rotation).toBeCloseTo(Math.PI / 2);
  });

  it('follows another easing', () => {
    const easeIn = (progress) => progress * progress;
    const frame = getParticleFrame({ particle: { ...SHARD, easing: easeIn }, nowMs: 2500 });

    expect(frame.x).toBeCloseTo(35);
  });

  it('shows it where it ends at its end', () => {
    expect(getParticleFrame({ particle: SHARD, nowMs: 3000 })).toMatchObject({
      x: 110,
      y: 60,
      opacity: 0,
    });
  });

  it.each([
    ['just before its start', 1999],
    ['just after its end', 3001],
    ['at a time that is not a number', Number.NaN],
  ])('shows nothing %s', (_, nowMs) => {
    expect(getParticleFrame({ particle: SHARD, nowMs })).toBeNull();
  });
});

describe('isParticleOver', () => {
  it('keeps a particle that has not started yet', () => {
    expect(isParticleOver({ particle: SHARD, nowMs: 0 })).toBe(false);
  });

  it('keeps it until the end of its time, the end included', () => {
    expect(isParticleOver({ particle: SHARD, nowMs: 2999 })).toBe(false);
    expect(isParticleOver({ particle: SHARD, nowMs: 3000 })).toBe(false);
  });

  it('forgets it past its end', () => {
    expect(isParticleOver({ particle: SHARD, nowMs: 3001 })).toBe(true);
  });

  it('forgets a particle whose times are not numbers', () => {
    expect(isParticleOver({ particle: { ...SHARD, startMs: Number.NaN }, nowMs: 2500 })).toBe(true);
    expect(isParticleOver({ particle: SHARD, nowMs: Number.NaN })).toBe(true);
  });
});
