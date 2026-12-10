// Pictures for visual questions (SVG strings) and the tap-to-program robot puzzle.
// Option pictures are keyed by the option's original index, so they follow the shuffled order.
(function (root) {
  'use strict';
  const C = { teal: '#2ec4b6', violet: '#7b61ff', sun: '#ffb627', pink: '#ff6fa5', ink: '#17324d', sky: '#7fd0ff' };
  const svg = (w, h, body, label = '') => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="vis" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;
  const pts = (a) => a.map((p) => p.join(',')).join(' ');
  const stroke = `stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"`;

  // Flat shapes and solids centred at (x, y) with half-size s.
  const SHAPES = {
    circle: (x, y, s) => `<circle cx="${x}" cy="${y}" r="${s}" fill="${C.teal}" ${stroke}/>`,
    square: (x, y, s) => `<rect x="${x - s}" y="${y - s}" width="${2 * s}" height="${2 * s}" fill="${C.sun}" ${stroke}/>`,
    triangle: (x, y, s) => `<polygon points="${pts([[x, y - s], [x + s * 1.1, y + s * 0.9], [x - s * 1.1, y + s * 0.9]])}" fill="${C.pink}" ${stroke}/>`,
    rectangle: (x, y, s) => `<rect x="${x - s * 1.3}" y="${y - s * 0.7}" width="${2.6 * s}" height="${1.4 * s}" fill="${C.sky}" ${stroke}/>`,
    // Isometric box centred on (x, y); w > 1 stretches the right-hand depth into a cuboid.
    cube: (x, y, s, w = 1) => {
      const k = 0.87 * s, h = s / 2;
      const P = [x - (k * w - k) / 2, y - (s - h * (1 + w)) / 2]; // front top corner
      const add = (...v) => v.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
      const L = [-k, -h], R = [k * w, -h * w], D = [0, s];
      return `<polygon points="${pts([P, add(P, R), add(P, R, L), add(P, L)])}" fill="#a99bff" ${stroke}/>`
        + `<polygon points="${pts([P, add(P, L), add(P, L, D), add(P, D)])}" fill="${C.violet}" ${stroke}/>`
        + `<polygon points="${pts([P, add(P, R), add(P, R, D), add(P, D)])}" fill="#5a43d6" ${stroke}/>`;
    },
    cone: (x, y, s) => `<polygon points="${pts([[x, y - s * 1.2], [x + s, y + s * 0.7], [x - s, y + s * 0.7]])}" fill="${C.sun}" ${stroke}/>`
      + `<ellipse cx="${x}" cy="${y + s * 0.7}" rx="${s}" ry="${s * 0.32}" fill="#e09a10" ${stroke}/>`,
    pyramid: (x, y, s) => `<polygon points="${pts([[x, y - s * 1.2], [x - s, y + s * 0.5], [x + s * 0.2, y + s * 0.9]])}" fill="${C.pink}" ${stroke}/>`
      + `<polygon points="${pts([[x, y - s * 1.2], [x + s * 0.2, y + s * 0.9], [x + s, y + s * 0.4]])}" fill="#d94d86" ${stroke}/>`,
  };
  // The cuboid is a cube stretched to the left.
  SHAPES.cuboid = (x, y, s) => SHAPES.cube(x, y, s * 0.7, 2);

  const one = (kind, label) => svg(80, 80, SHAPES[kind](40, 42, 24), label);
  // Tile layouts drawn in a square box sized to the widest arrangement (4 tiles), so all options share one scale.
  const tiles = (cells, label) => {
    const n = 20, box = 4 * n + 8;
    const w = Math.max(...cells.map((c) => c[0] + 1)) * n, h = Math.max(...cells.map((c) => c[1] + 1)) * n;
    const body = cells.map(([cx, cy]) => `<rect x="${(box - w) / 2 + cx * n + 1}" y="${(box - h) / 2 + cy * n + 1}" width="${n - 2}" height="${n - 2}" rx="2" fill="${C.sun}" ${stroke}/>`).join('');
    return svg(box, box, body, label);
  };

  const STEM = {
    Q3: () => svg(370, 70, ['circle', 'square', 'triangle', 'circle', 'square'].map((k, i) => SHAPES[k](35 + i * 60, 35, 20)).join('')
      + `<rect x="${335 - 22}" y="13" width="44" height="44" rx="8" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-dasharray="6 4"/><text x="335" y="44" text-anchor="middle" font-size="26" font-weight="800" fill="${C.ink}">?</text>`, 'circle, square, triangle, circle, square, ?'),
    Q9: () => svg(140, 130, SHAPES.cube(70, 62, 44), 'cube'),
    Q29: () => svg(140, 130, SHAPES.cube(70, 62, 44), 'cube'),
    Q31: () => svg(262, 120, SHAPES.square(60, 60, 34)
      + `<path d="M120 40 q 30 -20 60 0" fill="none" stroke="${C.ink}" stroke-width="3" marker-end="url(#ah)"/><text x="150" y="70" text-anchor="middle" font-size="18" font-weight="800" fill="${C.ink}">90°</text>`
      + `<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="${C.ink}"/></marker></defs>`
      + `<rect x="188" y="28" width="64" height="64" rx="10" fill="none" stroke="${C.ink}" stroke-width="2.5" stroke-dasharray="6 4"/><text x="220" y="70" text-anchor="middle" font-size="26" font-weight="800" fill="${C.ink}">?</text>`, 'square rotated 90 degrees'),
  };

  const OPT = {
    Q3: [() => one('circle'), () => one('square'), () => one('triangle')],
    Q17: [() => one('triangle'), () => one('square'), () => one('circle'), () => one('cube')],
    Q30: [() => one('cube'), () => one('cone'), () => one('pyramid'), () => one('cuboid')],
    Q31: [() => one('triangle'), () => one('rectangle'), () => one('square'), () => one('circle')],
    Q10: [() => tiles([[0, 0], [1, 0]]), () => tiles([[0, 0], [1, 0], [0, 1], [1, 1]]), () => tiles([[0, 0], [1, 0], [2, 0], [3, 0]]), () => tiles([[0, 0], [1, 0], [2, 0], [0, 2]])],
  };

  // ---- Robot puzzle: 3×3 grid, robot bottom-left facing up, star one step up and one step right.
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up, right, down, left
  const START = { x: 0, y: 2, dir: 0 }, STAR = { x: 1, y: 1 };
  // Runs a program (block names) and returns every state, so the game can animate it.
  function runRobot(program) {
    let s = { ...START, has: false };
    const states = [s];
    for (const b of program) {
      s = { ...s };
      if (b === 'move') { s.x = Math.max(0, Math.min(2, s.x + DIRS[s.dir][0])); s.y = Math.max(0, Math.min(2, s.y + DIRS[s.dir][1])); }
      if (b === 'turn') s.dir = (s.dir + 1) % 4;
      if (b === 'pick' && s.x + DIRS[s.dir][0] === STAR.x && s.y + DIRS[s.dir][1] === STAR.y) s.has = true;
      s.step = b;
      states.push(s);
    }
    return states;
  }
  function robotSvg(s) {
    const n = 64, g = [];
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g.push(`<rect x="${x * n + 2}" y="${y * n + 2}" width="${n - 4}" height="${n - 4}" rx="10" fill="#fffdf8" stroke="#c9d8e6" stroke-width="1.5" stroke-dasharray="4 3"/>`);
    if (!s.has) g.push(`<text x="${STAR.x * n + n / 2}" y="${STAR.y * n + n / 2 + 10}" text-anchor="middle" font-size="30">⭐</text>`);
    const cx = s.x * n + n / 2, cy = s.y * n + n / 2;
    g.push(`<g transform="translate(${cx} ${cy}) rotate(${s.dir * 90})" style="transition:transform .4s"><polygon points="0,-30 9,-20 -9,-20" fill="#d64535"/></g>`);
    g.push(`<text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="30">🤖</text>`);
    if (s.has) g.push(`<text x="${cx + 18}" y="${cy - 12}" font-size="18">⭐</text>`);
    return svg(3 * n, 3 * n, g.join(''), 'robot grid');
  }

  const api = { STEM, OPT, runRobot, robotSvg, BLOCKS: ['move', 'turn', 'pick'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VIS = api;
})(typeof window !== 'undefined' ? window : globalThis);
