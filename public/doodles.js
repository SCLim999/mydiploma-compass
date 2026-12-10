// Hand-drawn doodle icons (pen strokes, currentColor). DOODLE.name(size) returns an SVG string.
(function (root) {
  'use strict';
  const P = {
    brain: 'M17 12c-5 0-8 4-7 8-4 2-4 8 0 10-1 5 3 8 7 7 1 4 6 4 7 1 1 3 6 3 7-1 4 1 8-2 7-7 4-2 4-8 0-10 1-4-2-8-7-8-1-3-6-3-7 0-1-3-6-3-7 0z M24 13v25 M17 20c2 1 3 3 2 5 M31 20c-2 1-3 3-2 5 M16 31c2-1 4 0 5 2 M32 31c-2-1-4 0-5 2',
    robot: 'M12 18h24c2 0 3 1 3 3v14c0 2-1 3-3 3H12c-2 0-3-1-3-3V21c0-2 1-3 3-3z M24 18v-6 M22 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M18 25v3 M30 25v3 M19 33c3 2 7 2 10 0 M9 26H5 M39 26h4',
    bulb: 'M24 8c-7 0-11 5-11 11 0 5 4 7 5 11h12c1-4 5-6 5-11 0-6-4-11-11-11z M19 34h10 M20 38h8 M22 42h4 M24 2v3 M9 11l2 2 M39 11l-2 2 M5 21h3 M40 21h3',
    compass: 'M24 6c10 0 18 8 18 18s-8 18-18 18S6 34 6 24 14 6 24 6z M30 18l-4 9-8 3 4-9z M24 9v3 M24 36v3 M9 24h3 M36 24h3',
    cap: 'M4 19l20-9 20 9-20 9z M12 23v8c0 3 6 5 12 5s12-2 12-5v-8 M44 19v11 M42 35l2-5 2 5z',
    star: 'M24 6l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z',
    check: 'M9 26l9 9 22-24',
    pencil: 'M10 38l4-11 20-20 7 7-20 20z M14 27l7 7 M30 11l7 7 M10 38l-2 4 4-2',
  };
  const svg = (name, size = 40, extra = '') =>
    `<svg viewBox="0 0 48 48" width="${size}" height="${size}" class="doodle" aria-hidden="true" ${extra}><path d="${P[name]}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const api = Object.fromEntries(Object.keys(P).map((k) => [k, (size, extra) => svg(k, size, extra)]));
  // A loose curved arrow; flip with CSS when it needs to point the other way.
  api.arrow = (w = 70) => `<svg viewBox="0 0 70 40" width="${w}" height="${(w * 40) / 70}" class="doodle arrow" aria-hidden="true"><path d="M4 30c14-18 36-22 54-11 M48 11l11 8-12 4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // A wavy pen underline that stretches to its container.
  api.squiggle = () => `<svg viewBox="0 0 200 14" preserveAspectRatio="none" class="squiggle" aria-hidden="true"><path d="M2 9c20-8 30 6 50 0s30-8 50 0 30 6 50 0 30-6 46 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
  // Stage doodles
  api.STAGE = { brain: 'brain', tech: 'robot', cb: 'bulb', self: 'compass', passport: 'cap' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DOODLE = api;
})(typeof window !== 'undefined' ? window : globalThis);
