// Future Passport report: shared by the game (after the last stage) and report.html?id=... (from the server).
// Text comes from I18N (i18n.js) in the current language.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (v) => (v == null ? 'n/a' : Math.round(v) + '%');
  const DIM = () => Object.fromEntries(MDC.DIMS.map((d) => [d.id, I18N.dim(d)]));

  function radar(apt) {
    const dims = MDC.DIMS, names = DIM(), n = dims.length, cx = 170, cy = 160, R = 115;
    const pt = (i, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const ring = (f) => dims.map((_, i) => pt(i, R * f).join(',')).join(' ');
    const poly = dims.map((d, i) => pt(i, (R * (apt[d.id] ?? 0)) / 100).join(',')).join(' ');
    const labels = dims.map((d, i) => {
      const [x, y] = pt(i, R + 26);
      return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" class="r-label" font-size="15" font-weight="700">${esc(names[d.id].short)} ${pct(apt[d.id])}</text>`;
    }).join('');
    return `<svg class="radar" viewBox="-45 -5 430 330" role="img" aria-label="${esc(I18N.t('secB'))}">
      ${[0.25, 0.5, 0.75, 1].map((f) => `<polygon class="r-grid" points="${ring(f)}" fill="none"/>`).join('')}
      ${dims.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" class="r-grid"/>`).join('')}
      <polygon class="r-area" points="${poly}"/>${labels}</svg>`;
  }

  const pts = (v) => (v == null ? 'n/a' : Math.round(v) + '/100');
  const bar = (label, v, kind = 'hp', icon = '') =>
    `<div class="bar ${kind}"><span>${icon}${esc(label)}</span><div class="track"><div class="fill" style="width:${v ?? 0}%"></div></div><b>${pts(v)}</b></div>`;

  // "Each skill score is based on 3 questions" (a range when skills differ, as in Full mode).
  function basis(r, meta) {
    const n = Object.values(r.aptCount || {}).filter((x) => x > 0);
    if (!n.length) return '';
    const lo = Math.min(...n), hi = Math.max(...n);
    const hint = meta.mode === 'full' ? '' : I18N.t('sentSep') + I18N.t('fullHint');
    return `<p class="note">${esc(I18N.t('basedOn', { n: lo === hi ? lo : `${lo}–${hi}` }))}${esc(hint)}</p>`;
  }

  // ---- Boarding-pass look: check-in (expected SPM grades), boarding passes and a departures board.
  // Decorative barcode, the same bars for the same text.
  function barcode(s, w = 168, h = 42) {
    let seed = [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), x = 0, bars = '';
    while (x < w - 3) { seed = (seed * 1103515245 + 12345) >>> 0; const bw = 1 + ((seed >>> 16) % 3); bars += `<rect x="${x}" width="${bw}" height="${h}"/>`; x += bw + 1 + ((seed >>> 20) % 3); }
    return `<svg class="barcode" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${bars}</svg>`;
  }
  // Split-flap board text: one tile per character, flipping in one after another.
  const flap = (s) => `<span class="flap" aria-label="${esc(s)}">${[...String(s)].map((c, i) => `<span style="--i:${i}" aria-hidden="true">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</span>`;
  const why = (e) => { const t = I18N.t, sub = t('subj');
    return t('notYet', { x: e.missing.map((m) => (m.kind === 'credits' ? t('needCredits', { n: m.n }) : t(m.kind === 'credit' ? 'needCredit' : 'needPass', { s: sub[m.s] }))).join(t('listSep')) }); };

  function checkin(g) {
    const t = I18N.t, sub = t('subj'), opt = (v, cur) => `<option value="${v}" ${String(cur ?? '') === String(v) ? 'selected' : ''}>${v === '' ? '–' : v}</option>`;
    return `<section class="section checkin no-print">${'<h3>' + esc(t('checkin')) + '</h3>'}
      <p class="note">${esc(t('checkinSub'))}</p>
      <div class="grades">${MDC.CORE.map((s) => `<label>${esc(sub[s])}<select data-g="${s}">${['', ...MDC.GRADES].map((v) => opt(v, g[s])).join('')}</select></label>`).join('')}
        <label>${esc(t('otherCredits'))}<select data-g="other">${[0, 1, 2, 3, 4, 5, 6].map((v) => opt(v, g.other ?? 0)).join('')}</select></label>
      </div></section>`;
  }

  function flights(r, meta) {
    const t = I18N.t, g = meta.grades, code = (m) => 'MDC-' + m.id;
    const el = (m) => MDC.eligible(m.id, g);
    const pass = (m, i) => { const d = I18N.disc(m), e = el(m);
      return `<article class="pass${i ? '' : ' first'}">
        <div class="pass-main">
          <div class="pass-head"><span>✈ ${esc(t('boardingPass'))}</span>${i === 0 ? `<span class="best">${esc(t('bestMatch'))}</span>` : ''}</div>
          <div class="route"><div><small>${esc(t('from'))}</small><b>SPM</b></div><span class="plane" aria-hidden="true">✈</span><div><small>${esc(t('to'))}</small><b>${esc(t('college'))}</b></div></div>
          <h4>${THEME.icon(m.id, 26)} ${esc(d.name)}</h4>
          <dl class="fields">
            <div><dt>${esc(t('passenger'))}</dt><dd>${esc(meta.visitorId || meta.avatar || '-')}</dd></div>
            <div><dt>${esc(t('flight'))}</dt><dd>${code(m)}</dd></div>
            <div><dt>${esc(t('matchL'))}</dt><dd>${pct(m.score)}</dd></div>
            <div><dt>${esc(t('classL'))}</dt><dd>${esc(I18N.band(m.band))}</dd></div>
          </dl>
          <p class="note">${esc(t('buildsOn', { a: m.strengths.map((id) => (DIM()[id] || { short: id }).short).join(t('and')) }))}</p>
          <p class="pass-status ${e ? (e.ok ? 'ok' : 'no') : ''}">${esc(e ? (e.ok ? t('stEligible') : why(e)) : t('checkInFirst'))}</p>
        </div>
        <div class="pass-stub">
          <small>${esc(t('gate'))}</small><b class="gate">${i + 1}</b>
          <small>${esc(t('flight'))}</small><b>${code(m)}</b>
          ${barcode(code(m) + (meta.visitorId || ''))}
        </div>
        ${e && e.ok ? `<span class="stamp" aria-hidden="true">${esc(t('eligible'))}</span>` : ''}
      </article>`; };
    const onlyElig = meta.board === 'elig';
    const rows = r.matches.map((m) => ({ m, e: el(m) })).filter((x) => !onlyElig || (x.e && x.e.ok));
    return `<div class="passes">${r.top3.map(pass).join('')}</div>
      <div class="board">
        <div class="board-head"><h4>${esc(t('departures'))}</h4>
          <div class="board-filter no-print">${['all', 'elig'].map((f) => `<button class="theme-btn" data-f="${f}" aria-pressed="${(meta.board || 'all') === f}">${esc(t(f === 'all' ? 'filterAll' : 'filterElig'))}</button>`).join('')}</div></div>
        <table><thead><tr><th>${esc(t('flight'))}</th><th>${esc(t('destination'))}</th><th>${esc(t('matchL'))}</th><th>${esc(t('boardStatus'))}</th></tr></thead>
        <tbody>${rows.map(({ m, e }) => `<tr><td>${flap(code(m))}</td><td>${esc(I18N.disc(m).short)}</td><td>${flap(pct(m.score))}</td>
          <td class="st ${e ? (e.ok ? 'ok' : 'no') : ''}">${flap(t(e ? (e.ok ? 'stEligible' : 'stNotYet') : 'stCheckin'))}</td></tr>`).join('')}</tbody></table>
        ${onlyElig && !rows.length ? `<p class="note">${esc(t('noneEligible'))}</p>` : ''}
      </div>
      <p class="note">${esc(t('reqNote'))}</p>`;
  }

  // ---- Board-game look: the study path as a winding board, SPM -> diploma -> degree or work -> career.
  // Squares run left to right on row 1 and right to left on row 2 (a snake); each one says which way the arrow points.
  function path(r, meta) {
    const t = I18N.t, top = r.top3[0], d = I18N.disc(top), dc = ` data-d="${top.id}"`;
    const sq = (head, sub, attrs = '', inner = '') => ({ head, sub, attrs, inner });
    const squares = [
      sq(t('sqStart'), t('sqStartSub'), ' class="start"', `<span class="piece">${THEME.hero(meta.avatar, 30)}</span>`),
      sq(t('sqDiploma'), d.name, dc, THEME.icon(top.id, 26)),
      sq(t('sqRest'), t('sqRestSub'), ' class="rest"', '<span class="emo" aria-hidden="true">🧃</span>'),
      sq(t('sqFork'), t('sqForkSub'), ' class="fork"', '<span class="emo" aria-hidden="true">🔀</span>'),
      sq(t('sqDegree'), t('sqDegreeSub', { x: d.short }), dc, '<span class="emo" aria-hidden="true">🎓</span>'),
      sq(t('sqTry'), t('sqTrySub'), ' class="bonus"', '<span class="emo" aria-hidden="true">⭐</span>'),
      sq(t('sqWork'), d.about, dc, '<span class="emo" aria-hidden="true">💼</span>'),
      sq(t('sqFinish'), t('sqFinishSub'), ' class="finish"', '<span class="emo" aria-hidden="true">🏁</span>'),
    ];
    const dir = (i) => (i < 3 ? 'r' : i === 3 ? 'd' : i < 7 ? 'l' : '');
    return `<section class="section path">
      <h3>${esc(t('pathTitle'))}</h3><p class="note">${esc(t('pathSub'))}</p>
      <ol class="squares">${squares.map((s, i) => `<li${s.attrs} data-dir="${dir(i)}" style="--r:${i < 4 ? 1 : 2};--c:${i < 4 ? i + 1 : 8 - i}">
        <span class="band"></span>${s.inner}<b>${esc(s.head)}</b><span class="sub">${esc(s.sub)}</span></li>`).join('')}</ol>
      <p class="others">${esc(t('otherSquares'))} ${r.top3.slice(1).map((m) => `<span class="lot" data-d="${m.id}">${esc(I18N.disc(m).short)}</span>`).join(' ')}</p>
    </section>`;
  }

  // ---- Blueprint look: each diploma card gets a drawing with dimension lines (duration, fee),
  // an entry-requirements callout and the matching formula worked through with this student's numbers.
  function drawing(m, r) {
    const t = I18N.t, sub = t('subj'), p = MDC.PROGRAMME[m.id] || {};
    const rule = { ...MDC.ENTRY.base, ...MDC.ENTRY[m.id] };
    const entry = [t('needCredits', { n: rule.credits }), ...rule.credit.map((s) => t('needCredit', { s: sub[s] })), ...rule.pass.map((s) => t('needPass', { s: sub[s] }))].join(t('listSep'));
    const n = (v) => (v == null ? '–' : Math.round(v));
    const parts = [m.aptitude, m.interest, r.readiness];
    const formula = parts.every((v) => v != null) ? `M = 0.6×${n(parts[0])} + 0.3×${n(parts[1])} + 0.1×${n(parts[2])} ≈ ${n(m.score)}` : '';
    const dim = (label, value) => `<div class="dim"><span class="dim-line" aria-hidden="true"></span><span class="dim-text"><small>${esc(label)}</small>${esc(value)}</span></div>`;
    return `<div class="dwg">
      ${dim(t('dimDuration'), p.years ? t('years', { n: p.years }) : t('tbc'))}
      ${dim(t('dimFee'), p.fee ? 'RM ' + Number(p.fee).toLocaleString() : t('tbc'))}
      <p class="callout"><small>${esc(t('dimEntry'))}</small>${esc(entry)}</p>
      ${formula ? `<p class="formula" title="${esc(t('formulaL'))}">${formula}</p>` : ''}
      <div class="title-block"><span>${esc(t('dwgNo'))} MDC-${m.id}</span><span>${esc(t('scaleL'))}</span></div>
    </div>`;
  }

  // ---- Y2K look: a 9:16 card made for screenshots (Instagram Story). Deliberately no visitor ID or QR:
  // either one opens the student's full report, so neither goes on something meant to be posted.
  function story(r, meta) {
    const t = I18N.t, persona = I18N.profile(r.profiles[0]);
    const star = (cls) => `<span class="st ${cls}" aria-hidden="true">${PIX.icon('star', 28, { y: '#ff4fb4', k: '#2433d6', w: '#ffffff' })}</span>`;
    return `<section class="section share">
      <h3>${esc(t('storyTitle'))}</h3><p class="note">${esc(t('storySub'))}</p>
      <div class="story" role="img" aria-label="${esc(t('storyHead'))}: ${esc(persona.name)}">
        <div class="story-bar" aria-hidden="true"><span>my_result.jpg</span><i></i><i></i><i></i></div>
        ${star('s1')}${star('s2')}${star('s3')}<span class="sticker k1" aria-hidden="true">💖</span><span class="sticker k2" aria-hidden="true">✨</span><span class="sticker k3" aria-hidden="true">🎓</span>
        <p class="story-kicker">${esc(t('storyHead'))}</p>
        <div class="story-av">${THEME.hero(meta.avatar, 64)}</div>
        <p class="story-name">${esc(persona.name)}</p>
        <p class="story-line">${esc(persona.meaning)}</p>
        <p class="story-kicker">${esc(t('storyTop'))}</p>
        <ol class="story-top">${r.top3.map((m, i) => `<li><span class="n">${i + 1}</span>${THEME.icon(m.id, 22)}<span class="nm">${esc(I18N.disc(m).short)}</span><b>${pct(m.score)}</b></li>`).join('')}</ol>
        <p class="story-foot">${esc(t('storyFoot'))}<br><b>MyDiploma Compass</b></p>
      </div>
    </section>`;
  }

  // meta: { visitorId, date, schoolLevel (English value), mode, saved, counselling }
  window.renderReport = function (el, r, meta) {
    const t = I18N.t, dims = DIM();
    const persona = I18N.profile(r.profiles[0]);
    const link = `${location.origin}/report.html?id=${encodeURIComponent(meta.visitorId || '')}&lang=${I18N.lang}`;
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    const levelIdx = I18N.UI.en.levels.indexOf(meta.schoolLevel);
    const level = levelIdx >= 0 ? t('levels')[levelIdx] : meta.schoolLevel;
    const int = MDC.DISCIPLINES.map((d) => ({ d, v: r.interest[d.id] })).filter((x) => x.v != null).sort((a, b) => b.v - a.v);
    const tips = [...(r.weakDims || []).map((id) => I18N.sug(id, '')).filter(Boolean), t('booth', { x: I18N.disc(r.matches[0]).short })];
    const H = (key) => `<h3>${THEME.icon(key, 28)}${esc(t(key))}</h3>`;
    const board = THEME.is('boarding');
    if (board) meta.grades = meta.grades || {}; // kept on meta so a language or look switch keeps them; never sent anywhere
    el.innerHTML = `
    <article class="card passport">
      <header>
        <div>
          <div class="kicker">MyDiploma Compass · Open Day</div>
          <h1>${esc(t('title'))}</h1>
          <div class="persona">${THEME.hero(meta.avatar, 56)}<div>${t('yourClass') ? `<small>${esc(t('yourClass'))}</small>` : ''}<strong><span class="hl">${esc(t('persona', { name: persona.name }))}</span></strong></div></div>
          <p>${esc(t('personaLine', { m: persona.meaning, a: persona.action }))}</p>
          ${board ? `<span class="stamp approved" aria-hidden="true">${esc(t('approved'))}</span>` : ''}
          ${r.profiles.length > 1 ? `<div class="note">${esc(t('also'))} ${r.profiles.slice(1).map((p) => esc(I18N.profile(p).name)).join(t('listSep'))}</div>` : ''}
        </div>
        <div class="qr-box">
          ${meta.saved ? `<div class="qr-win">${QR.svg(link, 150)}<b>${esc(t('scanQr'))}</b></div>
            ${local ? '<div class="note">Staff: phones cannot open "localhost". Open the game using the server\'s network address.</div>' : ''}` : ''}
          <button class="btn secondary no-print" onclick="window.print()">${esc(t('savePdf'))}</button>
        </div>
      </header>

      ${THEME.is('board') ? path(r, meta) : ''}
      ${THEME.is('y2k') ? story(r, meta) : ''}
      <section class="section">${H('secA')}
        <div class="meta">
          <div><b>${esc(t('visitorId'))}</b>${esc(meta.visitorId || t('notSaved'))}</div>
          <div><b>${esc(t('date'))}</b>${esc(meta.date)}</div>
          <div><b>${esc(t('schoolLevel'))}</b>${esc(level || '-')}</div>
          <div><b>${esc(t('status'))}</b>${esc(t('completed'))} · ${esc(t(meta.mode === 'full' ? 'full' : 'quick'))}</div>
        </div>
      </section>

      <section class="section two">
        <div>${H('secB')}${radar(r.aptitude)}${basis(r, meta)}${r.rushed >= 3 ? `<p class="note rushed">${esc(I18N.t('rushedNote', { n: r.rushed }))}</p>` : ''}</div>
        <div>
          ${H('secC')}
          <div class="bars">${int.map((x) => bar(I18N.disc(x.d).short, x.v, 'mp', THEME.icon(x.d.id, 18))).join('')}</div>
          <div style="margin-top:22px">${H('secD')}</div>
          <div class="bars">${bar(t('readiness'), r.readiness, 'exp')}</div>
          <p class="note">${esc(t('readinessNote'))}</p>
        </div>
      </section>

      ${board ? checkin(meta.grades) + `<section class="section">${H('secE')}<div id="flights">${flights(r, meta)}</div></section>` : ''}
      <section class="section"${board ? ' hidden' : ''}>${H('secE')}
        ${t('hpMp') ? `<p class="note legend">${esc(t('hpMp'))}</p>` : ''}
        <div class="grid top3">${r.top3.map((m, i) => { const d = I18N.disc(m); return `
          <div class="disc${i ? '' : ' first'}" data-d="${m.id}">
            ${i === 0 ? `<span class="best">${esc(t('bestMatch'))}</span>` : ''}
            <div class="rank">#${i + 1} ${THEME.icon(m.id, 40)}</div>
            <h4>${esc(d.name)}</h4>
            <div class="pct"><span class="hl${i ? ' green' : ''}">${pct(m.score)}</span></div>
            <div class="bars stats">${bar('HP', m.score, 'hp stat')}${bar('MP', m.interest, 'mp stat')}</div>
            <span class="chip">${esc(I18N.band(m.band))}</span>
            <p>${esc(t('buildsOn', { a: m.strengths.map((id) => (dims[id] || { short: id }).short).join(t('and')) }))}${esc(t('sentSep'))}${esc(I18N.quad(m.quadrant, m.quadrantText))}</p>
            <p class="note">${esc(d.about)}</p>
            ${THEME.is('blueprint') ? drawing(m, r) : ''}
          </div>`; }).join('')}
        </div>
        <details style="margin-top:18px"><summary>${esc(t('seeAll'))}</summary>
          <div class="bars" style="margin-top:10px">${r.matches.map((m) => bar(I18N.disc(m).short, m.score, 'hp', THEME.icon(m.id, 18))).join('')}</div>
        </details>
      </section>

      <section class="section">${H('secF')}
        <ul class="tips">${tips.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      </section>

      ${meta.saved ? `<section class="section no-print">
        <div class="btn-row" style="justify-content:flex-start">
          <button class="btn" id="counsel" ${meta.counselling ? 'disabled' : ''}>${esc(t(meta.counselling ? 'counselDone' : 'counsel'))}</button>
        </div>
        <p class="note">${esc(t('openLater'))} <a href="report.html?id=${encodeURIComponent(meta.visitorId)}">report.html?id=${esc(meta.visitorId)}</a></p>
      </section>` : ''}

      <p class="section small-print">${esc(t('disclaimer'))}</p>
    </article>`;

    if (board) {
      const fl = el.querySelector('#flights');
      const redraw = () => { fl.innerHTML = flights(r, meta); fl.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { meta.board = b.dataset.f; redraw(); })); };
      el.querySelectorAll('[data-g]').forEach((s) => (s.onchange = () => { meta.grades[s.dataset.g] = s.dataset.g === 'other' ? Number(s.value) : s.value; redraw(); }));
      redraw();
    }
    const btn = el.querySelector('#counsel');
    if (btn) btn.onclick = async () => {
      btn.disabled = true;
      const res = await fetch('/api/counselling', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visitorId: meta.visitorId }) }).catch(() => null);
      if (res && res.ok) meta.counselling = true; // survives a language switch re-render
      btn.textContent = t(res && res.ok ? 'counselDone' : 'counselFail');
    };
  };
  window.escHtml = esc;
})();
