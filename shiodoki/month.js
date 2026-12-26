'use strict';
/* 1か月カレンダーと、候補日を友だちに送る機能 */
const MONTH = (() => {
  const TINT = ['#ffffff', '#edf4fa', '#d9e8f4', '#c0d9ec'];
  const DAY = 864e5, dow = (t) => new Date(t).getUTCDay(), key = (t) => ymd(t).replace(/-/g, '');
  const md = (t) => { const d = new Date(t); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), w: '日月火水木金土'[d.getUTCDay()] }; };

  /* 祝日は法律の決まりから計算する（振替休日と、祝日にはさまれた休日を含む） */
  const cache = {};
  function holidays(y) {
    if (cache[y]) return cache[y];
    const U = (m, d) => Date.UTC(y, m - 1, d), nth = (m, n) => U(m, 1 + ((8 - dow(U(m, 1))) % 7) + (n - 1) * 7), eq = (c) => Math.floor(c + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
    const base = new Set([U(1, 1), nth(1, 2), U(2, 11), U(2, 23), U(3, eq(20.8431)), U(4, 29), U(5, 3), U(5, 4), U(5, 5), nth(7, 3), U(8, 11), nth(9, 3), U(9, eq(23.2488)), nth(10, 2), U(11, 3), U(11, 23)]), all = new Set(base);
    for (const t of base) { if (dow(t) === 0) { let s = t + DAY; while (base.has(s)) s += DAY; all.add(s); } if (base.has(t + 2 * DAY) && !base.has(t + DAY)) all.add(t + DAY); }
    return (cache[y] = all);
  }

  /* 候補日は場所ごとに、この端末に保存する */
  const pk = (p) => p.lat.toFixed(2) + ',' + p.lon.toFixed(2);
  let M = null, sel = null, err = false, seq = 0, shared = null, undo = null; // undo: リセットした直後だけ、元に戻せるように持っておく
  const picks = () => (shared && shared.key === pk(place) ? shared.days : store.get('picks', {})[pk(place)] || []).filter((t) => t >= today()).sort((a, b) => a - b);
  function setPicks(days) { const all = store.get('picks', {}); shared = null; if (days.length) all[pk(place)] = days; else delete all[pk(place)]; store.set('picks', all); }

  async function build(p) {
    const t0 = today(), start = t0 - dow(t0) * DAY, n = Math.ceil((dow(t0) + 31) / 7) * 7, H = await tideSeries(p.st, start, p.off, n + 4), turns = turnsOf(H, n + 1);
    const days = Array.from({ length: n }, (_, i) => {
      const t = start + i * DAY, v = []; for (let m = 0; m <= 1440; m += 30) { const x = level(H, i * 1440 + m); if (Number.isFinite(x)) v.push(x); }
      return { i, t, ...md(t), past: t < t0, name: tideName(t), sun: sunTimes(t, p.lat, p.lon), g: v.length > 40 ? Math.max(...v) - Math.min(...v) : null, turns: turns.filter((x) => x.m >= i * 1440 && x.m < (i + 1) * 1440).map((x) => ({ ...x, d: x.m - i * 1440 })), off: dow(t) === 0 || holidays(md(t).y).has(t) };
    });
    const gs = days.map((d) => d.g).filter((g) => g !== null), lo = Math.min(...gs), hi = Math.max(...gs), all = H.slice(24, 24 * (n + 1)).filter(Number.isFinite), top = Math.max(...all), bot = Math.min(...all), pad = Math.max(0, (60 - top + bot) / 2);
    for (const d of days) d.lv = d.g === null || hi - lo < 1 ? 0 : Math.min(3, Math.floor(((d.g - lo) / (hi - lo)) * 4));
    return { p, base: t0, start, H, days, hi: top + pad, lo: bot - pad };
  }
  async function refresh() {
    const n = ++seq, p = place;
    if (M && (M.p !== p || M.base !== today())) { M = null; sel = null; draw(); }
    err = false;
    try { const r = M || (await build(p)); if (n !== seq) return; M = r; } catch (e) { if (n !== seq) return; err = true; }
    if (ui.tab === 'week' && ui.month) draw();
  }

  function chart(D) {
    const x = (m) => 7 + (m / 1440) * 352, y = (v) => 26 + ((M.hi - v) / (M.hi - M.lo)) * 72, line = curve(M, D.i, x, y, 10), { rise, set } = D.sun;
    const stop = (m, o) => `<stop offset="${(m / 1440).toFixed(4)}" stop-color="#1d3f63" stop-opacity="${o}"/>`, C = '#45515d';
    const labels = D.turns.map((t) => { const X = x(t.d), a = X < 36 ? 'start' : X > 330 ? 'end' : 'middle'; return `<text x="${a === 'start' ? 12 : a === 'end' ? 354 : X}" y="${t.high ? y(t.v) - 8 : y(t.v) + 16}" text-anchor="${a}" fill="${C}">${hm(t.d)}</text>`; }).join('');
    const rx = Math.max(54, x(rise) - 5), sx = Math.min(306, x(set) + 5);
    const aria = D.turns.map((t) => (t.high ? '満潮' : '干潮') + hm(t.d)).join('、') + `。日の出${hm(rise)}、日の入り${hm(set)}`;
    return `<svg viewBox="0 0 366 144" role="img" aria-label="${aria}" font-size="12"><defs><linearGradient id="msun">${stop(rise - 60, 0.14)}${stop(rise - 25, 0.08)}${stop(rise, 0)}${stop(set, 0)}${stop(set + 25, 0.08)}${stop(set + 60, 0.14)}</linearGradient><clipPath id="mplot"><rect x="7" y="0" width="352" height="137" rx="10"/></clipPath></defs>
<g clip-path="url(#mplot)">${line ? `<path d="${line}L359 137L7 137Z" fill="${SEA}"/>` : ''}<rect x="7" y="0" width="352" height="137" fill="url(#msun)"/></g>${line ? `<path d="${line}" fill="none" stroke="${ACC}" stroke-width="2" stroke-linejoin="round"/>` : `<text x="183" y="64" text-anchor="middle" fill="${C}">潮位の予測がまだありません</text>`}${labels}${sunIcon(rx - 41, 119, true)}${sunIcon(sx, 119, false)}<g font-size="11" fill="${C}"><text x="${rx}" y="130" text-anchor="end">${hm(rise)}</text><text x="${sx + 17}" y="130">${hm(set)}</text></g></svg>`;
  }
  const seg = '<div class="seg" role="group" aria-label="期間"><a href="#week">7日間</a><a href="#month" aria-current="true">1か月</a></div>';
  function draw() {
    if (M && M.p !== place) { M = null; sel = null; }
    const el = $('week'), head = `<div class="head"><h1>${esc(place.name)}</h1>${seg}</div>`, f = document.activeElement?.dataset?.cell ?? null, fp = document.activeElement?.dataset?.act === 'pick';
    if (!M) { el.innerHTML = head + (err ? '<div class="msg"><span>データを取得できませんでした</span><button type="button" data-act="retry">再読み込み</button></div>' : '<div class="msg" role="status">読み込んでいます</div>'); return; }
    const P = picks(), first = M.days.find((d) => !d.past);
    if (sel === null) sel = P.find((t) => M.days.some((d) => d.t === t)) ?? first.t;
    const D = M.days.find((d) => d.t === sel) || first, on = P.includes(D.t), ahead = Math.round((D.t - M.base) / DAY);
    const cells = M.days.map((d) => {
      const n = d.d === 1 || d === first ? `<span class="md">${d.mo}/${d.d}</span>` : d.d, c = d.off ? WARN : d.w === '土' ? ACC : INK;
      return d.past ? `<span class="past">${d.d}</span>` : `<button type="button" data-cell="${d.i}" aria-pressed="${d === D}" aria-label="${d.mo}月${d.d}日 ${d.w} ${d.name}${P.includes(d.t) ? ' 候補' : ''}" style="background:${TINT[d.lv]};color:${c}">${n}<small>${d.name}</small>${P.includes(d.t) ? '<i></i>' : ''}</button>`;
    }).join('');
    el.innerHTML = head + (far(M.p) ? `<div class="s sub mfar">${esc(far(M.p))}</div>` : '') + `<div class="dows" aria-hidden="true">${[...'日月火水木金土'].map((w) => `<span>${w}</span>`).join('')}</div><div class="card cal">${cells}</div>
<div class="card mday"><div class="mhead"><h2>${D.mo}月${D.d}日 ${D.w}<span class="sub">${D.name}</span></h2><button type="button" class="pickb${on ? ' on' : ''}" data-act="pick"><span>${on ? '候補から外す' : '候補にする'}</span></button></div>${chart(D)}${ahead < 7 ? `<a class="wxl" href="#week/${ahead}">天気と風を見る${chev('M9 6l6 6-6 6')}</a>` : ''}</div>`
      + (P.length ? `<div class="card cand"><span><i></i>候補 ${P.length}日</span><button type="button" class="reset" data-act="clear">リセット</button><button type="button" data-act="send">友だちに送る</button></div>` : undo && undo.key === pk(place) ? '<div class="card cand"><span role="status">候補をリセットしました</span><button type="button" data-act="undo">元に戻す</button></div>' : '') + credit(false);
    if (f !== null) el.querySelector(`[data-cell="${f}"]`)?.focus({ preventScroll: true }); else if (fp) el.querySelector('[data-act="pick"]')?.focus({ preventScroll: true });
  }

  /* 送る文とリンク。リンクの位置は約1kmに丸める */
  function message() {
    const p = place, P = picks(), days = P.map((t) => {
      const d = md(t), i = M.days.find((x) => x.t === t), hi = i ? i.turns.filter((x) => x.high).map((x) => hm(x.d)).join('、') : '', s = sunTimes(t, p.lat, p.lon);
      return `${d.mo}/${d.d}(${d.w}) ${tideName(t)}\n${hi ? '満潮 ' + hi + '\n' : ''}日の出 ${hm(s.rise)}　日の入 ${hm(s.set)}`;
    });
    const url = `${location.origin}${location.pathname}#month/${p.lat.toFixed(2)},${p.lon.toFixed(2)}/${encodeURIComponent(p.name)}/${P.map(key).join('.')}`;
    return { head: `${p.name}の釣り候補` + (p.name === p.stn ? '' : `（潮は${p.stn}）`), days, url };
  }
  function openSend() {
    const x = message(), dlg = $('send'), text = `${x.head}\n\n${x.days.join('\n\n')}\n\n${x.url}`, can = !!navigator.share;
    dlg.innerHTML = `<div class="shead"><h2>候補日を送る</h2><button type="button" data-x="close">閉じる</button></div><div class="stext"><p>${esc(x.head)}</p>${x.days.map((d) => { const [a, ...b] = d.split('\n'); return `<p>${esc(a)}<small>${b.map(esc).join('<br>')}</small></p>`; }).join('')}<p class="slink">しおどきで開くリンク</p></div>${can ? '<button type="button" class="go" data-x="share">LINEなどで送る</button><button type="button" class="copy" data-x="copy">文をコピー</button>' : '<button type="button" class="go" data-x="copy">文をコピー</button>'}`;
    dlg.onclick = async (e) => {
      const a = e.target === dlg ? 'close' : e.target.closest('[data-x]')?.dataset.x;
      if (a === 'close') dlg.close();
      else if (a === 'share') { try { await navigator.share({ text }); dlg.close(); } catch (er) { /* 送るのをやめたときは開いたままにする */ } }
      else if (a === 'copy') { const b = e.target.closest('button'); try { await navigator.clipboard.writeText(text); b.textContent = 'コピーしました'; } catch (er) { b.textContent = 'コピーできませんでした'; } }
    };
    dlg.showModal();
  }

  // 送られたリンクを開く。自分が選んでいた場所は上書きせず、開いている間だけ切り替える
  async function open(at, name, days) {
    const [la, lo] = at.split(',').map(Number);
    if (!(la > 23 && la < 46.5 && lo > 122 && lo < 155)) return false;
    try { await catalog(); } catch (e) { return false; }
    let n = ''; try { n = decodeURIComponent(name || '').slice(0, 30); } catch (e) { /* 名前なしで開く */ }
    const p = makePlace(la, lo, n || undefined), list = String(days || '').split('.').filter((s) => /^\d{8}$/.test(s)).slice(0, 31).map((s) => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6)));
    place = p; ui.F = null; ui.pin = null; M = null; sel = null; shared = { key: pk(p), days: list };
    return true;
  }
  addEventListener('hashchange', () => { undo = null; });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#week button'); if (!b || !ui.month || !M) return;
    if (b.dataset.cell !== undefined) { sel = M.days[+b.dataset.cell].t; draw(); }
    else if (b.dataset.act === 'pick') { const t = sel, P = picks(); undo = null; setPicks(P.includes(t) ? P.filter((x) => x !== t) : [...P, t]); draw(); }
    else if (b.dataset.act === 'clear') { undo = { key: pk(place), days: picks() }; setPicks([]); draw(); $('week').querySelector('[data-act="undo"]')?.focus({ preventScroll: true }); }
    else if (b.dataset.act === 'undo' && undo) { setPicks(undo.days); undo = null; draw(); $('week').querySelector('[data-act="clear"]')?.focus({ preventScroll: true }); }
    else if (b.dataset.act === 'send') openSend();
  });
  return { draw, refresh, open, holidays };
})();
