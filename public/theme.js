// Visual themes the visitor can pick: warm tropical (default), boarding pass, board game, blueprint, Y2K stickers, 8-bit RPG, scrapbook journal, sky islands.
// Each theme has its own stylesheet (theme-<id>.css), icon set and a few wording overrides.
// Load in <head> right after <link id="theme-css">, so the right stylesheet applies before first paint.
(function (root) {
  'use strict';
  const IDS = ['tropical', 'boarding', 'board', 'blueprint', 'y2k', 'rpg', 'journal', 'islands'];
  const NAMES = {
    en: { tropical: 'Tropical', boarding: 'Boarding pass', board: 'Board game', blueprint: 'Blueprint', y2k: 'Y2K', rpg: '8-bit RPG', journal: 'Journal', islands: 'Sky islands', label: 'Style' },
    ms: { tropical: 'Tropika', boarding: 'Pas masuk', board: 'Permainan papan', blueprint: 'Pelan biru', y2k: 'Y2K', rpg: 'RPG 8-bit', journal: 'Jurnal', islands: 'Pulau langit', label: 'Gaya' },
    zh: { tropical: '热带', boarding: '登机牌', board: '桌游', blueprint: '蓝图', y2k: '千禧 Y2K', rpg: '像素 RPG', journal: '手账', islands: '天空岛', label: '风格' },
  };
  // Wording that differs by theme; anything not listed uses i18n.js (written for the RPG theme).
  const base = {
    en: { gameTitle: 'Discover Your Strengths. Explore Your Future.', heroSub: 'Play four short challenges and get your own Future Passport.',
      chooseAvatar: '1. Choose your explorer', chooseMode: '2. Choose your adventure', start: 'Start mission 🚀',
      passport: 'Future Passport', cleared: '{name} cleared!', secF: 'F · Your next adventure', yourClass: '', hpMp: '' },
    ms: { gameTitle: 'Kenali Kekuatan Anda. Terokai Masa Depan Anda.', heroSub: 'Mainkan empat cabaran ringkas dan dapatkan Pasport Masa Depan anda sendiri.',
      chooseAvatar: '1. Pilih penjelajah anda', chooseMode: '2. Pilih pengembaraan anda', start: 'Mulakan misi 🚀',
      passport: 'Pasport Masa Depan', cleared: '{name} selesai!', secF: 'F · Pengembaraan anda seterusnya', yourClass: '', hpMp: '' },
    zh: { gameTitle: '发现你的强项。探索你的未来。', heroSub: '完成四个小挑战，领取属于你的未来护照。',
      chooseAvatar: '1. 选择你的探险家', chooseMode: '2. 选择你的旅程', start: '开始任务 🚀',
      passport: '未来护照', cleared: '{name} 通关！', secF: 'F · 你的下一段冒险', yourClass: '', hpMp: '' },
  };
  const WORDS = {
    tropical: {
      en: { ...base.en, start: "Jom, let's go!", mapBrief: 'Your route: follow the compass through each challenge to your Future Passport',
        mapDone: 'Route complete! Your Future Passport is ready.', clearedSub: 'Nice one! Back to your route for the next challenge.', youAreHere: 'You are here', bestMatch: 'Best match' },
      ms: { ...base.ms, start: 'Jom, mula!', mapBrief: 'Laluan anda: ikut kompas melalui setiap cabaran ke Pasport Masa Depan anda',
        mapDone: 'Laluan selesai! Pasport Masa Depan anda sudah sedia.', clearedSub: 'Syabas! Kembali ke laluan anda untuk cabaran seterusnya.', youAreHere: 'Anda di sini', bestMatch: 'Paling sepadan' },
      zh: { ...base.zh, start: '出发吧！', mapBrief: '你的路线：跟着指南针完成每个挑战，抵达未来护照',
        mapDone: '路线完成！你的未来护照已经准备好了。', clearedSub: '做得好！回到路线，继续下一个挑战。', youAreHere: '你在这里', bestMatch: '最匹配' },
    },
    boarding: {
      en: { ...base.en, gameTitle: 'Next stop: your future.', heroSub: 'Clear four checkpoints to earn your Future Passport and your boarding passes.', start: 'Check in ✈',
        chooseAvatar: '1. Choose your traveller', chooseMode: '2. Choose your journey', mapBrief: 'Your itinerary: clear each checkpoint to reach your Future Passport',
        mapDone: 'All checkpoints cleared! Your passport is ready to collect.', clearedSub: 'Stamp collected. Back to your itinerary for the next checkpoint.',
        cleared: 'Checkpoint cleared: {name}', youAreHere: 'Now boarding', bestMatch: 'Best route', secE: 'E · Your boarding passes', secF: 'F · Before you fly' },
      ms: { ...base.ms, gameTitle: 'Destinasi seterusnya: masa depan anda.', heroSub: 'Lepasi empat pusat pemeriksaan untuk mendapat Pasport Masa Depan dan pas masuk anda.', start: 'Daftar masuk ✈',
        chooseAvatar: '1. Pilih pengembara anda', chooseMode: '2. Pilih perjalanan anda', mapBrief: 'Jadual perjalanan: lepasi setiap pusat pemeriksaan untuk sampai ke Pasport Masa Depan anda',
        mapDone: 'Semua pusat pemeriksaan selesai! Pasport anda sedia untuk diambil.', clearedSub: 'Cop diperoleh. Kembali ke jadual perjalanan untuk pusat pemeriksaan seterusnya.',
        cleared: 'Pusat pemeriksaan selesai: {name}', youAreHere: 'Sedang menaiki', bestMatch: 'Laluan terbaik', secE: 'E · Pas masuk anda', secF: 'F · Sebelum berlepas' },
      zh: { ...base.zh, gameTitle: '下一站：你的未来。', heroSub: '通过四个检查站，领取你的未来护照和登机牌。', start: '办理值机 ✈',
        chooseAvatar: '1. 选择你的旅客形象', chooseMode: '2. 选择你的旅程', mapBrief: '你的行程：通过每个检查站，抵达你的未来护照',
        mapDone: '所有检查站都已通过！你的护照可以领取了。', clearedSub: '已盖章。回到行程，前往下一个检查站。',
        cleared: '检查站通过：{name}', youAreHere: '正在登机', bestMatch: '最佳航线', secE: 'E · 你的登机牌', secF: 'F · 起飞之前' },
    },
    board: {
      en: { ...base.en, gameTitle: 'Plan your future like a board game.', heroSub: 'Move through four squares of challenges and land on your Future Passport.', start: 'Roll the dice 🎲',
        chooseAvatar: '1. Choose your game piece', chooseMode: '2. Choose your game', mapBrief: 'Your board: move square by square to your Future Passport',
        mapDone: 'You reached the end of the board! Collect your passport.', clearedSub: 'Nice move! Back to the board for your next square.',
        cleared: '{name} complete!', youAreHere: 'Your piece', bestMatch: 'Top square', secE: 'E · Your diploma squares', secF: 'F · Your next moves' },
      ms: { ...base.ms, gameTitle: 'Rancang masa depan anda seperti permainan papan.', heroSub: 'Gerak melalui empat petak cabaran dan mendarat di Pasport Masa Depan anda.', start: 'Baling dadu 🎲',
        chooseAvatar: '1. Pilih buah permainan anda', chooseMode: '2. Pilih permainan anda', mapBrief: 'Papan anda: gerak petak demi petak ke Pasport Masa Depan anda',
        mapDone: 'Anda sampai ke hujung papan! Ambil pasport anda.', clearedSub: 'Langkah yang bagus! Kembali ke papan untuk petak seterusnya.',
        cleared: '{name} selesai!', youAreHere: 'Buah anda', bestMatch: 'Petak teratas', secE: 'E · Petak diploma anda', secF: 'F · Langkah seterusnya' },
      zh: { ...base.zh, gameTitle: '像玩桌游一样规划你的未来。', heroSub: '走过四格挑战，抵达你的未来护照。', start: '掷骰子 🎲',
        chooseAvatar: '1. 选择你的棋子', chooseMode: '2. 选择你的玩法', mapBrief: '你的棋盘：一格一格走向未来护照',
        mapDone: '你走到了棋盘终点！领取你的护照吧。', clearedSub: '走得好！回到棋盘，前往下一格。',
        cleared: '{name} 完成！', youAreHere: '你的棋子', bestMatch: '首选地块', secE: 'E · 你的文凭地块', secF: 'F · 你的下一步' },
    },
    blueprint: {
      en: { ...base.en, gameTitle: 'Plan your future like an engineer.', heroSub: 'Four measured challenges, one precise Future Passport.', start: 'Start drafting ✎',
        chooseAvatar: '1. Choose your drafter', chooseMode: '2. Choose your project scope', mapBrief: 'Project plan: complete each stage to finish your Future Passport',
        mapDone: 'All stages signed off. Your passport drawing is ready.', clearedSub: 'Stage signed off. Back to the plan for the next one.',
        cleared: '{name}: signed off', youAreHere: 'You are here', bestMatch: 'Best fit', secE: 'E · Diploma drawings', secF: 'F · Next steps' },
      ms: { ...base.ms, gameTitle: 'Rancang masa depan anda seperti jurutera.', heroSub: 'Empat cabaran terukur, satu Pasport Masa Depan yang tepat.', start: 'Mula melukis ✎',
        chooseAvatar: '1. Pilih pelukis anda', chooseMode: '2. Pilih skop projek anda', mapBrief: 'Pelan projek: lengkapkan setiap peringkat untuk menyiapkan Pasport Masa Depan anda',
        mapDone: 'Semua peringkat telah disahkan. Lukisan pasport anda sudah sedia.', clearedSub: 'Peringkat disahkan. Kembali ke pelan untuk peringkat seterusnya.',
        cleared: '{name}: disahkan', youAreHere: 'Anda di sini', bestMatch: 'Paling sesuai', secE: 'E · Lukisan diploma', secF: 'F · Langkah seterusnya' },
      zh: { ...base.zh, gameTitle: '像工程师一样规划你的未来。', heroSub: '四个精确测量的挑战，一本精准的未来护照。', start: '开始绘图 ✎',
        chooseAvatar: '1. 选择你的绘图员', chooseMode: '2. 选择项目范围', mapBrief: '项目计划：完成每个阶段，绘制你的未来护照',
        mapDone: '所有阶段都已签核。你的护照图纸已经完成。', clearedSub: '阶段已签核。回到计划，进入下一阶段。',
        cleared: '{name}：已签核', youAreHere: '你在这里', bestMatch: '最佳匹配', secE: 'E · 文凭图纸', secF: 'F · 下一步' },
    },
    y2k: {
      en: { ...base.en, gameTitle: 'Discover your diploma vibe ✨', heroSub: 'Four mini challenges. One very shareable result.', start: 'Start ▶',
        chooseAvatar: '1. Pick your avatar', chooseMode: '2. Pick your mode', mapBrief: 'Loading your future… clear each level to unlock your passport',
        mapDone: '100% loaded! Your Future Passport is ready.', clearedSub: 'Level unlocked ✨ Back to the map for the next one.',
        cleared: '{name} unlocked!', youAreHere: 'you ✨', bestMatch: 'No.1 match 💖', secE: 'E · Your top matches', secF: 'F · Your next level' },
      ms: { ...base.ms, gameTitle: 'Kenali vibe diploma anda ✨', heroSub: 'Empat cabaran mini. Satu keputusan yang sangat mudah dikongsi.', start: 'Mula ▶',
        chooseAvatar: '1. Pilih avatar anda', chooseMode: '2. Pilih mod anda', mapBrief: 'Memuatkan masa depan anda… selesaikan setiap tahap untuk membuka pasport anda',
        mapDone: '100% dimuatkan! Pasport Masa Depan anda sudah sedia.', clearedSub: 'Tahap dibuka ✨ Kembali ke peta untuk tahap seterusnya.',
        cleared: '{name} dibuka!', youAreHere: 'anda ✨', bestMatch: 'Padanan No.1 💖', secE: 'E · Padanan teratas anda', secF: 'F · Tahap seterusnya' },
      zh: { ...base.zh, gameTitle: '测出你的文凭气质 ✨', heroSub: '四个小挑战，一个超适合分享的结果。', start: '开始 ▶',
        chooseAvatar: '1. 选择你的头像', chooseMode: '2. 选择模式', mapBrief: '正在加载你的未来… 通关每一关，解锁你的护照',
        mapDone: '加载完成 100%！你的未来护照已准备好。', clearedSub: '关卡已解锁 ✨ 回到地图，继续下一关。',
        cleared: '{name} 已解锁！', youAreHere: '你 ✨', bestMatch: '第一名匹配 💖', secE: 'E · 你的最佳匹配', secF: 'F · 你的下一关' },
    },
    rpg: {},
    journal: {
      en: { ...base.en, mapDone: 'Every page done! Claim your passport.', mapBrief: 'Your plan: finish each page to reach your Future Passport',
        clearedSub: 'You earned a star. Back to your plan for the next page.', youAreHere: 'you are here!', bestMatch: 'best match!' },
      ms: { ...base.ms, mapDone: 'Semua halaman selesai! Tuntut pasport anda.', mapBrief: 'Rancangan anda: siapkan setiap halaman untuk sampai ke Pasport Masa Depan anda',
        clearedSub: 'Anda memperoleh bintang. Kembali ke rancangan anda untuk halaman seterusnya.', youAreHere: 'anda di sini!', bestMatch: 'paling sepadan!' },
      zh: { ...base.zh, mapDone: '每一页都完成了！领取你的护照吧。', mapBrief: '你的计划：完成每一页，抵达你的未来护照',
        clearedSub: '你获得了一颗星星。回到计划，继续下一页。', youAreHere: '你在这里！', bestMatch: '最匹配！' },
    },
    islands: {
      en: { ...base.en, mapDone: 'All islands cleared! Claim your passport.', mapBrief: 'Mission briefing: cross the islands to reach your Future Passport',
        clearedSub: 'You earned a badge. Back to the map for the next island.' },
      ms: { ...base.ms, mapDone: 'Semua pulau telah ditawan! Tuntut pasport anda.', mapBrief: 'Taklimat misi: seberangi pulau-pulau untuk sampai ke Pasport Masa Depan anda',
        clearedSub: 'Anda memperoleh lencana. Kembali ke peta untuk pulau seterusnya.' },
      zh: { ...base.zh, mapDone: '所有岛屿都已通关！领取你的护照吧。', mapBrief: '任务简报：穿越一座座岛屿，抵达你的未来护照',
        clearedSub: '你获得了一枚徽章。回到地图，前往下一座岛屿。' },
    },
  };
  // Icon keys: stage ids, discipline ids (D1–D8), report headings (secA–secF) and a few UI spots.
  const PIX_KEYS = { brain: 'book', tech: 'robot', cb: 'bulb', self: 'heart', passport: 'chest', secA: 'book', secB: 'sword', secC: 'heart',
    secD: 'potion', secE: 'compass', secF: 'star', star: 'star', lock: 'lock', quick: 'bolt', full: 'star', title: 'compass', cleared: 'chest' };
  const DOODLE_KEYS = { brain: 'brain', tech: 'robot', cb: 'bulb', self: 'compass', passport: 'cap', secA: 'pencil', secB: 'brain', secC: 'star',
    secD: 'check', secE: 'compass', secF: 'cap', star: 'star', cleared: 'star', title: 'compass' };
  const BOARD = { title: '✈️', passport: '🛂', star: '🛂', cleared: '🛂', quick: '🛫', full: '🌏' };
  const BOARDGAME = { title: '🎲', passport: '🏁', star: '⭐', cleared: '🎲', quick: '🎲', full: '🗺️' };
  const BLUE = { title: '📐', passport: '📋', star: '✔️', cleared: '📐', quick: '📏', full: '📐' };
  const Y2K = { title: '💿', passport: '💾', cleared: '💖', quick: '⚡', full: '🌐' };
  const EMOJI = { title: '🧭', passport: '🎓', star: '🏅', cleared: '🏅', quick: '⚡', full: '🌍' };
  // Tropical: a flat compass whose needle swings and settles (CSS animates .needle).
  const compass = (size) => `<svg class="compass" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#f5893a"/><circle cx="32" cy="32" r="23" fill="#fff6e9"/>
    <g fill="#12474a"><rect x="31" y="10" width="2" height="5" rx="1"/><rect x="31" y="49" width="2" height="5" rx="1"/><rect x="10" y="31" width="5" height="2" rx="1"/><rect x="49" y="31" width="5" height="2" rx="1"/></g>
    <g class="needle"><path d="M32 13 38 32H32Z" fill="#1fa4a0"/><path d="M32 13 26 32H32Z" fill="#14807c"/><path d="M32 51 38 32H32Z" fill="#f26b5b"/><path d="M32 51 26 32H32Z" fill="#d4513f"/></g>
    <circle cx="32" cy="32" r="3.5" fill="#12474a"/></svg>`;
  const emo = (e, size) => (e ? `<span class="emo" aria-hidden="true" style="font-size:${Math.round(size * 0.8)}px">${e}</span>` : '');
  // Emoji the engine already gives each stage and discipline.
  const engineEmoji = (key) => {
    const M = root.MDC; if (!M) return '';
    const x = M.STAGES.find((s) => s.id === key) || M.DISCIPLINES.find((d) => d.id === key);
    return x ? x.icon : '';
  };

  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
  let saved = null;
  try { saved = localStorage.getItem('mdcTheme'); } catch { /* storage blocked */ }
  let id = [params.get('theme'), saved].find((x) => IDS.includes(x)) || 'tropical';

  function apply() {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = id;
    const link = document.getElementById('theme-css');
    if (link) link.href = `theme-${id}.css`;
  }

  const THEME = {
    IDS, WORDS,
    get id() { return id; },
    is: (x) => id === x,
    set(x) { if (!IDS.includes(x)) return; id = x; try { localStorage.setItem('mdcTheme', x); } catch { /* ignore */ } apply(); },
    word: (lang, key) => ((WORDS[id][lang] || WORDS[id].en || {})[key]),
    icon(key, size = 36) {
      if (id === 'rpg') { const n = PIX_KEYS[key] || (root.PIX.DISC[key]); return n ? root.PIX.icon(n, size) : ''; }
      if (id === 'journal' && DOODLE_KEYS[key]) return root.DOODLE[DOODLE_KEYS[key]](size);
      if (id === 'tropical' && (key === 'title' || key === 'cleared')) return compass(size);
      if (id === 'tropical' && key === 'star') return emo('🌺', size);
      if (id === 'y2k' && key === 'star') return root.PIX.icon('star', size, { y: '#ff4fb4', k: '#2433d6', w: '#ffffff' });
      if (id !== 'rpg' && id !== 'journal' && key.startsWith('sec')) return '';
      return emo((id === 'boarding' && BOARD[key]) || (id === 'board' && BOARDGAME[key]) || (id === 'blueprint' && BLUE[key]) || (id === 'y2k' && Y2K[key]) || EMOJI[key] || engineEmoji(key), size);
    },
    hero: (avatar, size = 36, label) => (id === 'rpg' ? root.PIX.hero(avatar, size, label) : emo(avatar, size)),
    // Rating-scale marker for answer k (1–5).
    rate(k) {
      if (id !== 'rpg') return `<span aria-hidden="true">${['😐', '🙂', '😊', '😃', '🤩'][k - 1]}</span>`;
      return `<span class="hearts" aria-hidden="true">${[1, 2, 3, 4, 5].map((h) => root.PIX.icon('heart', 14, h <= k ? {} : { r: '#333c57', w: '#566c86' })).join('')}</span>`;
    },
    // "You are here" marker over the current stage.
    here(avatar, text) {
      if (id === 'rpg') return `<span class="here" aria-hidden="true">${text}${root.PIX.hero(avatar, 36)}</span>`;
      if (id === 'journal') return `<span class="here" aria-hidden="true"><span class="av">${avatar}</span>${root.DOODLE.arrow(46)}${text}</span>`;
      if (['tropical', 'boarding', 'board', 'blueprint', 'y2k'].includes(id)) return `<span class="here" aria-hidden="true"><span class="av">${avatar}</span>${text}</span>`;
      return `<span class="here" aria-hidden="true">${avatar}</span>`;
    },
    // Replay the compass needle swing (the top-bar compass stays on screen between pages).
    spin() {
      if (typeof document === 'undefined') return;
      document.querySelectorAll('.compass .needle').forEach((n) => { n.classList.remove('swing'); n.getBoundingClientRect(); n.classList.add('swing'); });
    },
    doneMark: (text) => (id === 'rpg' ? text : id === 'journal' ? root.DOODLE.check(30) : ['tropical', 'boarding', 'board', 'blueprint', 'y2k'].includes(id) ? '✓' : '🏅'),
    // Pen underline under page headings (journal only).
    underline: () => (id === 'journal' ? root.DOODLE.squiggle() : ''),
    switcher(el, onChange) {
      const lang = (root.I18N && root.I18N.lang) || 'en', N = NAMES[lang] || NAMES.en;
      el.setAttribute('aria-label', N.label);
      el.innerHTML = IDS.map((x) => `<button class="theme-btn" data-theme="${x}" aria-pressed="${x === id}">${N[x]}</button>`).join('');
      el.querySelectorAll('[data-theme]').forEach((b) => (b.onclick = () => { THEME.set(b.dataset.theme); THEME.switcher(el, onChange); onChange && onChange(); }));
    },
  };
  // Fill the brand icon and the style buttons; a style change fires 'themechange' so pages can re-render.
  THEME.mount = () => {
    const icon = document.querySelector('[data-brand-icon]');
    if (icon) icon.innerHTML = THEME.icon('title', 30);
    const el = document.getElementById('theme');
    if (el) THEME.switcher(el, () => { THEME.mount(); dispatchEvent(new Event('themechange')); });
  };
  apply();
  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', THEME.mount);
  if (typeof module !== 'undefined' && module.exports) module.exports = THEME; else root.THEME = THEME;
})(typeof window !== 'undefined' ? window : globalThis);
