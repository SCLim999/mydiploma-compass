// Visual themes the visitor can pick: 8-bit RPG, scrapbook journal, sky islands.
// Each theme has its own stylesheet (theme-<id>.css), icon set and a few wording overrides.
// Load in <head> right after <link id="theme-css">, so the right stylesheet applies before first paint.
(function (root) {
  'use strict';
  const IDS = ['rpg', 'journal', 'islands'];
  const NAMES = {
    en: { rpg: '8-bit RPG', journal: 'Journal', islands: 'Sky islands', label: 'Style' },
    ms: { rpg: 'RPG 8-bit', journal: 'Jurnal', islands: 'Pulau langit', label: 'Gaya' },
    zh: { rpg: '像素 RPG', journal: '手账', islands: '天空岛', label: '风格' },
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
  const EMOJI = { title: '🧭', passport: '🎓', star: '🏅', cleared: '🏅', quick: '⚡', full: '🌍' };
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
  let id = [params.get('theme'), saved].find((x) => IDS.includes(x)) || 'rpg';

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
      if (id === 'islands' && key.startsWith('sec')) return '';
      return emo(EMOJI[key] || engineEmoji(key), size);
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
      return `<span class="here" aria-hidden="true">${avatar}</span>`;
    },
    doneMark: (text) => (id === 'rpg' ? text : id === 'journal' ? root.DOODLE.check(30) : '🏅'),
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
