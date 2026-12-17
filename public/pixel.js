// Pixel-art sprites (12×12). Each row is a string; each letter is a palette colour, '.' is transparent.
// PIX.icon(name, size) and PIX.hero(avatar, size) return SVG strings drawn with crisp square pixels.
(function (root) {
  'use strict';
  const PAL = {
    k: '#1a1c2c', w: '#f4f4f4', g: '#94b0c2', s: '#566c86', y: '#ffcd75', o: '#ef7d57', r: '#b13e53', p: '#5d275d',
    G: '#38b764', l: '#a7f070', b: '#3b5dc9', c: '#41a6f6', C: '#73eff7', n: '#8b5a2b', f: '#f2c3a0', h: '#333c57', t: '#b13e53',
  };
  const S = {
    heart: ['............', '..kk....kk..', '.krrk..krrk.', 'krwrrkkrrrrk', 'krrrrrrrrrrk', 'krrrrrrrrrrk', '.krrrrrrrrk.', '..krrrrrrk..', '...krrrrk...', '....krrk....', '.....kk.....', '............'],
    star: ['.....kk.....', '....kyyk....', '....kyyk....', 'kkkkyyyykkkk', 'kyyyywyyyyyk', '.kyyyyyyyyk.', '..kyyyyyyk..', '..kyyyyyyk..', '.kyyykkyyyk.', '.kyyk..kyyk.', 'kyk......kyk', 'kk........kk'],
    lock: ['....kkkk....', '...kk..kk...', '...k....k...', '...k....k...', '..kkkkkkkk..', '..kyyyyyyk..', '..kyykkyyk..', '..kyykkyyk..', '..kyyyyyyk..', '..kyyyyyyk..', '..kkkkkkkk..', '............'],
    chest: ['............', '..kkkkkkkk..', '.knnnnnnnnk.', 'knnnnnnnnnnk', 'kyyyyyyyyyyk', 'knnnnkknnnnk', 'knnnkyyknnnk', 'knnnnkknnnnk', 'knnnnnnnnnnk', 'kyyyyyyyyyyk', 'kkkkkkkkkkkk', '............'],
    book: ['............', '.kkkkkkkkkk.', '.kppppppppk.', '.kpppyypppk.', '.kppyppyppk.', '.kppyppyppk.', '.kpppyypppk.', '.kppppppppk.', '.kppppppppk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '............'],
    robot: ['.....yy.....', '.....kk.....', '.kkkkkkkkkk.', '.kggggggggk.', '.kgCCggCCgk.', '.kgCCggCCgk.', '.kggggggggk.', '.kggkkkkggk.', '.kggggggggk.', '.kkkkkkkkkk.', '..ks....sk..', '..kk....kk..'],
    bulb: ['....kkkk....', '...kyyyyk...', '..kyywyyyk..', '..kywyyyyk..', '..kyyyyyyk..', '..kyyyyyyk..', '...kyyyyk...', '....kyyk....', '....kssk....', '....kggk....', '....kssk....', '.....kk.....'],
    sword: ['..........kk', '.........kwk', '........kwgk', '.......kwgk.', '......kwgk..', '..k..kwgk...', '..kykwgk....', '...kykk.....', '..kykyk.....', '.kyk.kyk....', 'kyk.........', 'kk..........'],
    potion: ['....kkkk....', '....knnk....', '....kkkk....', '....kwgk....', '...kwgggk...', '..kwgggggk..', '.kGGGGGGGGk.', '.kGlGGGGGGk.', '.kGGGGGGGGk.', '.kGGGGGGGGk.', '..kGGGGGGk..', '...kkkkkk...'],
    compass: ['....kkkk....', '..kkyyyykk..', '.kywwrrwwyk.', 'kywwwrrwwwyk', 'kywwrrrrwwyk', 'kywwwkkwwwyk', 'kywwwkkwwwyk', 'kywwbbbbwwyk', 'kywwwbbwwwyk', '.kywwbbwwyk.', '..kkyyyykk..', '....kkkk....'],
    computer: ['............', '.kkkkkkkkkk.', '.kggggggggk.', '.kgbbbbbbgk.', '.kgbCbbbbgk.', '.kgbbCCbbgk.', '.kgbbbbbbgk.', '.kggggggggk.', '.kkkkkkkkkk.', '....kggk....', '..kkkkkkkk..', '............'],
    bolt: ['.....kkkkk..', '....kyyyk...', '...kyyyk....', '..kyyyk.....', '.kyyyykkkk..', '.kyyyyyyyk..', '.kkkkyyyk...', '....kyyk....', '...kyyk.....', '..kyyk......', '.kyk........', '.kk.........'],
    gear: ['....kkkk....', '.kkkkggkkkk.', '.kggggggggk.', '.kggkkkkggk.', 'kkggk..kggkk', 'kgggk..kgggk', 'kgggk..kgggk', 'kkggk..kggkk', '.kggkkkkggk.', '.kggggggggk.', '.kkkkggkkkk.', '....kkkk....'],
    coin: ['....kkkk....', '..kkyyyykk..', '.kywyyyyyyk.', '.kyyyooyyyk.', 'kyyyyooyyyyk', 'kyyyyooyyyyk', 'kyyyyooyyyyk', 'kyyyyooyyyyk', '.kyyyooyyyk.', '.kyyyyyyyyk.', '..kkyyyykk..', '....kkkk....'],
    palette: ['............', '...kkkkkk...', '.kknnnnnnkk.', 'knnrrnnccnnk', 'knnrrnnccnnk', 'knnnnnnnnnnk', 'knGGnnnyynnk', 'knGGnnnyynnk', '.knnnnnnnkk.', '..kkknnnk...', '.....kkk....', '............'],
    bars: ['............', '........kkk.', '........kck.', '.....kkkkck.', '.....kGkkck.', '..kkkkGkkck.', '..kykkGkkck.', '..kykkGkkck.', '..kykkGkkck.', '..kykkGkkck.', 'kkkkkkkkkkkk', '............'],
    house: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrrrrrk..', '.krrrrrrrrk.', 'kkkkkkkkkkkk', '.kggggggggk.', '.kgCCggCCgk.', '.kgCCggCCgk.', '.kggggnnggk.', '.kggggnnggk.', '.kkkkkkkkkk.'],
    flask: ['...kkkkkk...', '....kwgk....', '....kwgk....', '....kwgk....', '...kwgggk...', '..kwgggggk..', '.kcccccccck.', 'kccCccccccck', 'kcccccccccck', 'kcccccccccck', '.kcccccccck.', '..kkkkkkkk..'],
    hero: ['...kkkkkk...', '..khhhhhhk..', '.khhhhhhhhk.', '.khffffffhk.', '.kffkffkffk.', '.kffffffffk.', '..kffffffk..', '..kkttttkk..', '.kfkttttkfk.', '.kkttttttkk.', '..kttkkttk..', '..kkk..kkk..'],
    guide: ['......kk....', '.....kbbk...', '....kbbbk...', '...kbbybbk..', '.kkkkkkkkkk.', '..kffffffk..', '..kfkffkfk..', '..kwwwwwwk..', '.kbkwwwwkbk.', '.kbbkwwkbbk.', '.kbbbkkbbbk.', '.kkkkkkkkkk.'],
  };
  // Hero colours per avatar (hair, tunic). Avatar values stay the stored emoji.
  const HEROES = { '🚀': ['#333c57', '#b13e53'], '🤖': ['#566c86', '#41a6f6'], '🎨': ['#5d275d', '#ef7d57'],
    '🔬': ['#1a1c2c', '#38b764'], '🦉': ['#8b5a2b', '#ffcd75'], '🐯': ['#ef7d57', '#3b5dc9'] };

  function draw(rows, size, pal, label) {
    let rects = '';
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const ch = row[x]; let e = x + 1;
        while (e < row.length && row[e] === ch) e++;
        if (ch !== '.') rects += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${pal[ch] || PAL[ch]}"/>`;
        x = e;
      }
    });
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg class="px" viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" ${a11y}>${rects}</svg>`;
  }
  const api = {
    SPRITES: S,
    icon: (name, size = 36, pal = {}) => draw(S[name], size, pal),
    hero: (avatar, size = 36, label) => { const [h, t] = HEROES[avatar] || HEROES['🚀']; return draw(S.hero, size, { h, t }, label); },
    STAGE: { brain: 'book', tech: 'robot', cb: 'bulb', self: 'heart', passport: 'chest' },
    DISC: { D1: 'computer', D2: 'bolt', D3: 'gear', D4: 'coin', D5: 'palette', D6: 'bars', D7: 'house', D8: 'flask' },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PIX = api;
})(typeof window !== 'undefined' ? window : globalThis);
