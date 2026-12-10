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
      return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="15" font-weight="700" fill="#26313f">${esc(names[d.id].short)} ${pct(apt[d.id])}</text>`;
    }).join('');
    return `<svg viewBox="-45 -5 430 330" role="img" aria-label="${esc(I18N.t('secB'))}">
      ${[0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${ring(f)}" fill="none" stroke="#c9bfae" stroke-dasharray="3 4"/>`).join('')}
      ${dims.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" stroke="#c9bfae"/>`).join('')}
      <polygon points="${poly}" fill="#ffe45cb3" stroke="#2350a8" stroke-width="3" stroke-linejoin="round"/>${labels}</svg>`;
  }

  const bar = (label, v, cls = '') =>
    `<div class="bar"><span>${esc(label)}</span><div class="track"><div class="fill ${cls}" style="width:${v ?? 0}%"></div></div><b>${pct(v)}</b></div>`;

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
    const H = (key, icon) => `<h3>${DOODLE[icon](28)}${esc(t(key))}</h3>`;
    const NOTES = ['note-y', 'note-p', 'note-g'], TILT = [-1.5, 1.2, -.8];
    el.innerHTML = `
    <article class="card passport">
      <header>
        <div>
          <div class="note">MyDiploma Compass · Open Day</div>
          <h1>${esc(t('title'))}</h1>
          <div class="persona"><span class="hl">${esc(t('persona', { name: persona.name }))}</span></div>
          <p>${esc(t('personaLine', { m: persona.meaning, a: persona.action }))}</p>
          ${r.profiles.length > 1 ? `<div class="note">${esc(t('also'))} ${r.profiles.slice(1).map((p) => esc(I18N.profile(p).name)).join(t('listSep'))}</div>` : ''}
        </div>
        <div class="qr-box">
          ${meta.saved ? `<div class="polaroid tape">${QR.svg(link, 150)}<b>${esc(t('scanQr'))}</b></div>
            ${local ? '<div class="note">Staff: phones cannot open "localhost". Open the game using the server\'s network address.</div>' : ''}` : ''}
          <button class="btn secondary no-print" onclick="window.print()">${esc(t('savePdf'))}</button>
        </div>
      </header>

      <section class="section">${H('secA', 'pencil')}
        <div class="meta">
          <div><b>${esc(t('visitorId'))}</b>${esc(meta.visitorId || t('notSaved'))}</div>
          <div><b>${esc(t('date'))}</b>${esc(meta.date)}</div>
          <div><b>${esc(t('schoolLevel'))}</b>${esc(level || '-')}</div>
          <div><b>${esc(t('status'))}</b>${esc(t('completed'))} · ${esc(t(meta.mode === 'full' ? 'full' : 'quick'))}</div>
        </div>
      </section>

      <section class="section two">
        <div>${H('secB', 'brain')}${radar(r.aptitude)}</div>
        <div>
          ${H('secC', 'star')}
          <div class="bars">${int.map((x) => bar(I18N.disc(x.d).short, x.v, 'int')).join('')}</div>
          <div style="margin-top:22px">${H('secD', 'check')}</div>
          <div class="bars">${bar(t('readiness'), r.readiness)}</div>
          <p class="note">${esc(t('readinessNote'))}</p>
        </div>
      </section>

      <section class="section">${H('secE', 'compass')}
        <div class="grid top3">${r.top3.map((m, i) => { const d = I18N.disc(m); return `
          <div class="disc sticky tape ${NOTES[i]}" style="--r:${TILT[i]}deg">
            ${i === 0 ? `<span class="best" aria-hidden="true">${esc(t('bestMatch'))}${DOODLE.arrow(44)}</span>` : ''}
            <div class="rank">#${i + 1} <span class="icon">${m.icon}</span></div>
            <h4>${esc(d.name)}</h4>
            <div class="pct"><span class="hl${i ? ' green' : ''}">${pct(m.score)}</span></div>
            <span class="chip">${esc(I18N.band(m.band))}</span>
            <p>${esc(t('buildsOn', { a: m.strengths.map((id) => (dims[id] || { short: id }).short).join(t('and')) }))}${esc(t('sentSep'))}${esc(I18N.quad(m.quadrant, m.quadrantText))}</p>
            <p class="note">${esc(d.about)}</p>
          </div>`; }).join('')}
        </div>
        <details style="margin-top:18px"><summary>${esc(t('seeAll'))}</summary>
          <div class="bars" style="margin-top:10px">${r.matches.map((m) => bar(`${m.icon} ${I18N.disc(m).short}`, m.score)).join('')}</div>
        </details>
      </section>

      <section class="section">${H('secF', 'cap')}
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
