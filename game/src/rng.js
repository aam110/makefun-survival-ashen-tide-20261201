/* rng.js — deterministic seeded random numbers for ASHEN TIDE.
   One job: give every system the same numbers on every run for a seed. */

'use strict';

/* Mulberry32: a small fast seeded PRNG. Returns a float in [0, 1). */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A tiny hash of a string into a 32-bit seed, so named things stay stable. */
function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* Integer in [min, max] inclusive from a random function. */
function randInt(rnd, min, max) {
  return min + Math.floor(rnd() * (max - min + 1));
}

/* Float in [min, max) from a random function. */
function randRange(rnd, min, max) {
  return min + rnd() * (max - min);
}

/* Pick one element of an array from a random function. */
function randPick(rnd, list) {
  return list[Math.floor(rnd() * list.length)];
}

/* Clamp a number into [min, max]. */
function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/* Linear interpolation. */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/* Smoothstep 0..1 for a value t already in 0..1. */
function smooth(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}

/* Distance between two points. */
function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
