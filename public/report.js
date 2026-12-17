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
    el.innerHTML = `
    <article class="card passport">
      <header>
        <div>
          <div class="kicker">MyDiploma Compass · Open Day</div>
          <h1>${esc(t('title'))}</h1>
          <div class="persona">${THEME.hero(meta.avatar, 56)}<div>${t('yourClass') ? `<small>${esc(t('yourClass'))}</small>` : ''}<strong><span class="hl">${esc(t('persona', { name: persona.name }))}</span></strong></div></div>
          <p>${esc(t('personaLine', { m: persona.meaning, a: persona.action }))}</p>
          ${r.profiles.length > 1 ? `<div class="note">${esc(t('also'))} ${r.profiles.slice(1).map((p) => esc(I18N.profile(p).name)).join(t('listSep'))}</div>` : ''}
        </div>
        <div class="qr-box">
          ${meta.saved ? `<div class="qr-win">${QR.svg(link, 150)}<b>${esc(t('scanQr'))}</b></div>
            ${local ? '<div class="note">Staff: phones cannot open "localhost". Open the game using the server\'s network address.</div>' : ''}` : ''}
          <button class="btn secondary no-print" onclick="window.print()">${esc(t('savePdf'))}</button>
        </div>
      </header>

      <section class="section">${H('secA')}
        <div class="meta">
          <div><b>${esc(t('visitorId'))}</b>${esc(meta.visitorId || t('notSaved'))}</div>
          <div><b>${esc(t('date'))}</b>${esc(meta.date)}</div>
          <div><b>${esc(t('schoolLevel'))}</b>${esc(level || '-')}</div>
          <div><b>${esc(t('status'))}</b>${esc(t('completed'))} · ${esc(t(meta.mode === 'full' ? 'full' : 'quick'))}</div>
        </div>
      </section>

      <section class="section two">
        <div>${H('secB')}${radar(r.aptitude)}${basis(r, meta)}</div>
        <div>
          ${H('secC')}
          <div class="bars">${int.map((x) => bar(I18N.disc(x.d).short, x.v, 'mp', THEME.icon(x.d.id, 18))).join('')}</div>
          <div style="margin-top:22px">${H('secD')}</div>
          <div class="bars">${bar(t('readiness'), r.readiness, 'exp')}</div>
          <p class="note">${esc(t('readinessNote'))}</p>
        </div>
      </section>

      <section class="section">${H('secE')}
        ${t('hpMp') ? `<p class="note legend">${esc(t('hpMp'))}</p>` : ''}
        <div class="grid top3">${r.top3.map((m, i) => { const d = I18N.disc(m); return `
          <div class="disc${i ? '' : ' first'}">
            ${i === 0 ? `<span class="best">${esc(t('bestMatch'))}</span>` : ''}
            <div class="rank">#${i + 1} ${THEME.icon(m.id, 40)}</div>
            <h4>${esc(d.name)}</h4>
            <div class="pct"><span class="hl${i ? ' green' : ''}">${pct(m.score)}</span></div>
            <div class="bars stats">${bar('HP', m.score, 'hp stat')}${bar('MP', m.interest, 'mp stat')}</div>
            <span class="chip">${esc(I18N.band(m.band))}</span>
            <p>${esc(t('buildsOn', { a: m.strengths.map((id) => (dims[id] || { short: id }).short).join(t('and')) }))}${esc(t('sentSep'))}${esc(I18N.quad(m.quadrant, m.quadrantText))}</p>
            <p class="note">${esc(d.about)}</p>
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
