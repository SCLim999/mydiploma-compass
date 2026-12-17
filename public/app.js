// MyDiploma Compass game flow (look comes from theme.js): title screen → map → 4 challenges → Future Passport.
(function () {
  const app = document.getElementById('app');
  const status = document.getElementById('status');
  const esc = window.escHtml;
  const t = I18N.t;
  const AVATARS = ['🚀', '🤖', '🎨', '🔬', '🦉', '🐯'];
  const LEVELS = I18N.UI.en.levels; // stored values stay English; labels are translated
  const IDLE_MS = 180000; // kiosk: reset to welcome after 3 minutes without input

  let S;
  const fresh = () => ({ mode: 'quick', avatar: AVATARS[0], schoolLevel: '', curious: '', consent: false,
    plan: null, stage: 0, idx: 0, answers: {}, times: {}, shown: {}, done: [], startedAt: 0, attemptId: null, visitorId: null, token: null, screen: null });
  S = fresh();
  const show = (fn) => { S.screen = fn; fn(); THEME.spin(); };

  // Language switch re-renders whatever screen is showing.
  I18N.switcher(document.getElementById('lang'), () => { THEME.mount(); S.screen && S.screen(); });
  addEventListener('themechange', () => S.screen && S.screen());

  // Kiosk idle reset
  let last = Date.now();
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => (last = Date.now())));
  setInterval(() => { if (S.plan && Date.now() - last > IDLE_MS) { S = fresh(); show(welcome); } }, 5000);

  // Elapsed timer
  setInterval(() => {
    if (!S.startedAt || S.finished) return (status.hidden = true);
    const s = Math.floor((Date.now() - S.startedAt) / 1000);
    status.hidden = false;
    status.innerHTML = `${THEME.hero(S.avatar, 22)} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);

  const api = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => (r.ok ? r.json() : null)).catch(() => null);

  function welcome() {
    S.finished = false;
    app.innerHTML = `
      <div class="hero"><h1>${THEME.icon('title', 72)}${esc(t('gameTitle'))}</h1>${THEME.underline()}
        <p>${esc(t('heroSub'))}</p></div>
      <div class="card" style="max-width:760px;margin:0 auto">
        ${THEME.is('rpg') ? `<div class="dialog"><div class="portrait">${PIX.icon('guide', 60)}</div>
          <div class="speech"><b>${esc(t('npc'))}</b><p class="more">${esc(t('npcHello'))}</p></div></div>` : ''}
        <label>${esc(t('chooseAvatar'))}</label>
        <div class="grid avatars">${AVATARS.map((a, i) => `<button class="choice" data-av="${a}" aria-pressed="${a === S.avatar}" aria-label="${esc(t('heroN', { n: i + 1 }))}">${THEME.hero(a, 56)}</button>`).join('')}</div>
        <label>${esc(t('chooseMode'))}</label>
        <div class="grid modes">
          <button class="choice" data-mode="quick" aria-pressed="${S.mode === 'quick'}"><b>${THEME.icon('quick', 22)} ${esc(t('quick'))}</b><small>${esc(t('quickInfo'))}</small></button>
          <button class="choice" data-mode="full" aria-pressed="${S.mode === 'full'}"><b>${THEME.icon('full', 22)} ${esc(t('full'))}</b><small>${esc(t('fullInfo'))}</small></button>
        </div>
        <label for="level">${esc(t('level'))}</label>
        <select id="level"><option value="">${esc(t('select'))}</option>${LEVELS.map((l, i) => `<option value="${esc(l)}" ${l === S.schoolLevel ? 'selected' : ''}>${esc(t('levels')[i])}</option>`).join('')}</select>
        <label for="curious">${esc(t('curious'))} <span class="note">${esc(t('optional'))}</span></label>
        <select id="curious"><option value="">${esc(t('notSure'))}</option>${MDC.DISCIPLINES.map((d) => `<option value="${d.id}" ${d.id === S.curious ? 'selected' : ''}>${esc(I18N.disc(d).name)}</option>`).join('')}</select>
        <label class="consent"><input type="checkbox" id="consent" ${S.consent ? 'checked' : ''}>
          <span>${esc(t('consent'))} <i>${esc(t('consentNo'))}</i></span></label>
        <div class="btn-row"><button class="btn" id="go" disabled>${esc(t('start'))}</button></div>
      </div>`;
    const go = app.querySelector('#go'), level = app.querySelector('#level');
    const curious = app.querySelector('#curious'), consent = app.querySelector('#consent');
    // Keep choices in S so a language switch does not lose them.
    const check = () => { S.schoolLevel = level.value; go.disabled = !level.value; };
    app.querySelectorAll('[data-av]').forEach((b) => (b.onclick = () => { S.avatar = b.dataset.av; app.querySelectorAll('[data-av]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    app.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { S.mode = b.dataset.mode; app.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    level.onchange = check; check();
    curious.onchange = () => (S.curious = curious.value);
    consent.onchange = () => (S.consent = consent.checked);
    go.onclick = async () => {
      S.plan = MDC.pick(S.mode); S.startedAt = Date.now();
      if (S.consent) {
        go.disabled = true;
        const r = await api('/api/start', { mode: S.mode, avatar: S.avatar, schoolLevel: S.schoolLevel, curiousAbout: S.curious, consent: true, lang: I18N.lang });
        if (r) Object.assign(S, { attemptId: r.attemptId, visitorId: r.visitorId, token: r.token });
      }
      show(map);
    };
  }

  function map() {
    const stages = MDC.STAGES;
    const stops = [...stages.map((st, i) => ({ ...st, ...I18N.stage(st), i })), { id: 'passport', name: t('passport'), blurb: t('passportBlurb'), i: stages.length }];
    app.innerHTML = `
      <div class="hero"><h2>${esc(t(S.done.length === stages.length ? 'mapDone' : 'mapBrief'))}</h2>${THEME.underline()}</div>
      <div class="trail">
        ${stops.map((st) => {
          const state = S.done.includes(st.id) ? 'done' : st.i === S.done.length ? 'current' : 'locked';
          const count = st.id === 'passport' ? '' : t('nQuestions', { n: S.plan[st.id].length });
          return `<button class="stop ${state}" data-i="${st.i}" ${state !== 'current' ? 'aria-disabled="true"' : ''}>
            <span class="art">${state === 'current' ? THEME.here(S.avatar, esc(t('youAreHere'))) : ''}${state === 'done' ? `<span class="clear">${THEME.doneMark(esc(t('clearTag')))}</span>` : ''}${(state === 'locked' && THEME.icon('lock', 48)) || THEME.icon(st.id, 48)}</span>
            <span class="label"><span class="lv">${esc(t('stageN', { n: st.i + 1 }))}</span>
            <span class="name">${esc(st.name)}</span>
            <span class="blurb">${esc(st.blurb)}</span>
            <span class="count">${esc(count)}</span></span>
          </button>`;
        }).join('')}
      </div>
      <div class="badges">${S.done.map((id) => `<span class="badge">${THEME.icon('star', 22)} ${esc(I18N.stage(stages.find((s) => s.id === id)).name)}</span>`).join('')}</div>`;
    app.querySelectorAll('.stop.current').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i;
      if (i === stages.length) return finish();
      S.stage = i; S.idx = 0; show(ask);
    }));
  }

  function ask() {
    const st = MDC.STAGES[S.stage], items = S.plan[st.id], q = items[S.idx];
    const total = Object.values(S.plan).flat().length, answered = Object.keys(S.answers).length;
    const tq = I18N.q(q);
    S.shown[q.id] ??= performance.now();
    const scale = I18N.scale(q.kind, q.kind === 'interest' ? MDC.SCALE : MDC.SCALE_AGREE);
    app.innerHTML = `
      <div class="progress" role="progressbar" aria-valuenow="${answered}" aria-valuemax="${total}"><div style="width:${(answered / total) * 100}%"></div></div>
      <div class="card question">
        <span class="tag">${THEME.icon(st.id, 26)} ${esc(I18N.stage(st).name)} · ${S.idx + 1} / ${items.length}</span>
        <h2>${esc(tq.text)}</h2>
        ${q.code ? `<pre class="code" lang="en">${esc(q.code)}</pre>` : ''}
        ${VIS.STEM[q.id] ? `<div class="stem-vis">${VIS.STEM[q.id]()}</div>` : ''}
        ${q.interactive === 'program' ? programHtml(q, tq)
          : q.kind === 'cognitive'
          ? `<div class="grid options${VIS.OPT[q.id] ? ' pics' : ''}">${q.shuffledOptions.map((o, k) => { const pic = VIS.OPT[q.id] && VIS.OPT[q.id][o.i];
              return `<button class="choice${pic ? ' pic' : ''}" data-v="${o.i}">${pic ? pic() : ''}<span><b>${'ABCD'[k]}.</b> ${esc(tq.options[o.i])}</span></button>`; }).join('')}</div>`
          : `<div class="grid scale">${scale.map((s, k) => `<button class="choice" data-v="${k + 1}">${THEME.rate(k + 1)}${esc(s)}</button>`).join('')}</div>`}
      </div>`;
    const answer = (v) => {
      S.answers[q.id] = v;
      S.times[q.id] = Math.round(performance.now() - S.shown[q.id]);
      if (++S.idx < items.length) return show(ask);
      S.done.push(st.id);
      show(() => cleared(st));
    };
    app.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => answer(+b.dataset.v)));
    if (q.interactive === 'program') bindProgram(q, tq, answer);
  }

  // Robot puzzle: tap each block once to build the program, then Run animates it and records the answer.
  function programHtml(q, tq) {
    return `<div class="robot">
      <div id="grid">${VIS.robotSvg(VIS.runRobot([])[0])}</div>
      <div class="robot-side">
        <div class="blocks">${q.blockOrder.map((i) => `<button class="choice block" data-b="${i}">${esc(tq.blocks[i])}</button>`).join('')}</div>
        <b>${esc(t('yourProgram'))}</b>
        <ol id="prog" class="prog"></ol>
        <div class="btn-row" style="justify-content:flex-start;margin-top:10px">
          <button class="btn secondary" id="clear">${esc(t('clear'))}</button>
          <button class="btn" id="run" disabled>${esc(t('run'))}</button>
        </div>
        <p id="robot-msg" class="robot-msg" aria-live="polite"></p>
      </div></div>`;
  }
  function bindProgram(q, tq, answer) {
    const prog = [], ol = app.querySelector('#prog'), run = app.querySelector('#run'), grid = app.querySelector('#grid');
    const blocks = app.querySelectorAll('[data-b]');
    const draw = () => {
      ol.innerHTML = prog.map((i) => `<li>${esc(tq.blocks[i])}</li>`).join('');
      blocks.forEach((b) => (b.disabled = prog.includes(+b.dataset.b)));
      run.disabled = prog.length !== q.blocks.length;
    };
    blocks.forEach((b) => (b.onclick = () => { prog.push(+b.dataset.b); draw(); }));
    app.querySelector('#clear').onclick = () => { prog.length = 0; draw(); };
    run.onclick = async () => {
      app.querySelectorAll('.robot button').forEach((b) => (b.disabled = true));
      const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const states = VIS.runRobot(prog.map((i) => VIS.BLOCKS[i]));
      for (const s of states.slice(1)) { await new Promise((r) => setTimeout(r, fast ? 150 : 650)); grid.innerHTML = VIS.robotSvg(s); }
      app.querySelector('#robot-msg').textContent = t(states[states.length - 1].has ? 'robotGot' : 'robotMissed');
      await new Promise((r) => setTimeout(r, fast ? 600 : 1400));
      answer(MDC.PERMS.findIndex((p) => p.join() === prog.join()));
    };
  }

  function cleared(st) {
    app.innerHTML = `<div class="card cleared" style="max-width:560px;margin:40px auto">
      <div class="big" aria-hidden="true">${THEME.icon('cleared', 84)}</div><h2>${esc(t('cleared', { name: I18N.stage(st).name }))}</h2>
      <p>${esc(t('clearedSub'))}</p>
      <div class="btn-row"><button class="btn" id="next">${esc(t('continue'))}</button></div></div>`;
    app.querySelector('#next').onclick = () => show(map);
  }

  async function finish() {
    S.finished = true;
    const duration = Math.round((Date.now() - S.startedAt) / 1000);
    let result = null, saved = false;
    if (S.attemptId) {
      const r = await api('/api/submit', { attemptId: S.attemptId, token: S.token, answers: S.answers, times: S.times, durationSec: duration });
      if (r) { result = r.result; saved = true; }
    }
    if (!result) result = MDC.score(S.answers, S.times); // offline or not consented: score in the browser
    const meta = { visitorId: saved ? S.visitorId : '', date: new Date().toISOString().slice(0, 10), schoolLevel: S.schoolLevel, mode: S.mode, avatar: S.avatar, saved };
    show(() => {
      renderReport(app, result, meta);
      const again = document.createElement('div');
      again.className = 'btn-row no-print';
      again.innerHTML = `<button class="btn secondary">${esc(t('newVisitor'))}</button>`;
      again.firstChild.onclick = () => { S = fresh(); show(welcome); scrollTo(0, 0); };
      app.appendChild(again);
    });
    scrollTo(0, 0);
  }

  show(welcome);
})();
