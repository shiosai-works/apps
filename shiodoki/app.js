'use strict';
const JMA = 'https://www.jma.go.jp/bosai/', OM = 'https://api.open-meteo.com/v1/forecast';
const INK = '#17212b', SUB = '#5c6874', ACC = '#1c66a3', WARN = '#ad4b08', BG = '#f2f4f6', SEA = '#e3eef7';
const DIRS = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('shiodoki.' + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('shiodoki.' + k, JSON.stringify(v)); } catch (e) { /* 保存できなくても動作は続ける */ } },
};

/* ---------- 日時（すべて日本時間） ---------- */
const p2 = (n) => String(n).padStart(2, '0');
const jst = (ms = Date.now()) => new Date(ms + 9 * 3600e3);
const today = () => { const d = jst(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
const nowMin = () => { const d = jst(); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const ymd = (t) => new Date(t).toISOString().slice(0, 10);
const hm = (m) => { m = ((m % 1440) + 1440) % 1440; return Math.floor(m / 60) + ':' + p2(m % 60); };

/* ---------- データの取得 ---------- */
const mem = new Map();
function load(url, ttl = 600e3) {
  const c = mem.get(url);
  if (c && Date.now() - c.t < ttl) return c.p;
  const p = fetch(url, { signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined }).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + url); return r.json(); });
  mem.set(url, { t: Date.now(), p });
  p.catch(() => mem.delete(url));
  return p;
}
const tideYear = (st, y) => load(`${JMA}tidelevel/const/tide_astro/tide_astro_${y}_${st}.json`, 864e5);

// 毎時の潮位を日をまたいで1列に並べる。先頭は base の前日0時
async function tideSeries(st, base, off, n = 11) {
  const days = Array.from({ length: n }, (_, i) => base + (i - 1) * 864e5);
  const years = [...new Set(days.map((t) => new Date(t).getUTCFullYear()))];
  const files = {};
  await Promise.all(years.map(async (y) => { files[y] = await tideYear(st, y).catch((e) => { if (y === new Date(base).getUTCFullYear()) throw e; return null; }); }));
  return days.flatMap((t) => {
    const s = ymd(t), a = files[s.slice(0, 4)]?.tide?.[s.slice(5, 7) + s.slice(8)];
    return Array.from({ length: 24 }, (_, h) => (a && Number.isFinite(a[h]) ? a[h] + off : NaN));
  });
}
// m は base の0時からの分。Catmull-Rom で毎時値の間をつなぐ
function level(H, m) {
  const x = m + 1440, i = Math.floor(x / 60), t = (x % 60) / 60, a = H[i - 1], b = H[i], c = H[i + 1], d = H[i + 2];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
function turnsOf(H, days = 9) {
  const out = [];
  let prev = level(H, -1380), dir = 0, flat = null;
  for (let m = -1379; m < days * 1440; m++) {
    const v = level(H, m), s = Math.sign(v - prev);
    if (!Number.isFinite(v)) { dir = 0; flat = null; }
    else if (s === 0) flat ??= m - 1;
    else { if (dir && s !== dir) { const at = flat === null ? m - 1 : Math.round((flat + m - 1) / 2); out.push({ m: at, high: dir > 0, v: Math.round(level(H, at)) }); } dir = s; flat = null; }
    prev = v;
  }
  // 日本海側などの、3cm未満の小さな上下は満潮・干潮として扱わない
  for (;;) {
    let k = -1, min = 3;
    for (let i = 0; i + 1 < out.length; i++) { const d = Math.abs(out[i + 1].v - out[i].v); if (d < min) { min = d; k = i; } }
    if (k < 0) return out;
    out.splice(k, 2);
  }
}
// 潮名は月と太陽の黄経差から決める
function tideName(t) {
  const d = (t + 3 * 3600e3 - Date.UTC(2000, 0, 1, 12)) / 864e5, r = Math.PI / 180, s = (x) => Math.sin(x * r);
  const M = 357.529 + 0.98560028 * d, sun = 280.459 + 0.98564736 * d + 1.915 * s(M) + 0.02 * s(2 * M);
  const L = 218.316 + 13.176396 * d, A = 134.963 + 13.064993 * d, D = 297.85 + 12.190749 * d, F = 93.272 + 13.22935 * d;
  const moon = L + 6.289 * s(A) - 1.274 * s(A - 2 * D) + 0.658 * s(2 * D) + 0.214 * s(2 * A) - 0.186 * s(M) - 0.114 * s(2 * F);
  const e = (((moon - sun) % 180) + 180) % 180;
  return e < 31 || e >= 163 ? '大潮' : e < 67 || e >= 127 ? '中潮' : e < 103 ? '小潮' : e < 115 ? '長潮' : '若潮';
}

// 日の出・日の入り（その日の0時からの分、日本時間）
function sunTimes(t, lat, lon) {
  const r = Math.PI / 180, calc = (sign) => {
    let m = 720 + sign * 330;
    for (let k = 0; k < 3; k++) {
      const d = (t + (m - 540) * 6e4 - Date.UTC(2000, 0, 1, 12)) / 864e5, M = (357.529 + 0.98560028 * d) * r, q = 280.459 + 0.98564736 * d;
      const L = (q + 1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * r, e = 23.439 * r, dec = Math.asin(Math.sin(e) * Math.sin(L));
      const eot = ((((q - Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / r + 180) % 360) + 360) % 360) - 180;
      const w = Math.acos((Math.sin(-0.833 * r) - Math.sin(lat * r) * Math.sin(dec)) / (Math.cos(lat * r) * Math.cos(dec))) / r;
      m = 720 - 4 * (lon - 135) - 4 * eot + sign * 4 * w;
    }
    return Math.round(m);
  };
  return { rise: calc(-1), set: calc(1) };
}

// 51（ごく弱い霧雨）は雨量がほとんどないので、くもりとして扱う
const wmo = (c) => (c <= 2 ? '晴れ' : c <= 51 ? 'くもり' : [71, 73, 75, 77, 85, 86].includes(c) ? '雪' : [56, 57, 66, 67].includes(c) ? '雨か雪' : '雨');
function jmaSlots(d) {
  const out = {}, A = d.areaTimeSeries, P = d.pointTimeSeries, temp = {}, mx = {}, mn = {};
  P.timeDefines.forEach((t, i) => { const k = t.dateTime.slice(0, 13); temp[k] = P.temperature[i]; mx[k] = P.maxTemperature?.[i]; mn[k] = P.minTemperature?.[i]; });
  const num = (v) => (v === '' || v == null || !Number.isFinite(+v) ? null : +v);
  A.timeDefines.forEach((t, i) => {
    const k = t.dateTime.slice(0, 13), w = A.wind[i] || {}, [lo, hi] = String(w.range || '').split(' ');
    out[k] = { dir: DIRS.includes(w.direction) ? w.direction : '', top: hi === 'INF' ? +lo : num(hi), range: hi === 'INF' ? lo + '以上' : lo && hi ? lo + '–' + hi : '–',
      sky: String(A.weather[i] || '').replace('または', 'か'), t: num(temp[k]), mx: num(mx[k]), mn: num(mn[k]), est: false };
  });
  return out;
}
function omSlots(d, est) {
  const out = {}, h = d.hourly;
  h.time.forEach((t, i) => {
    if (+t.slice(11, 13) % 3) return;
    let k = i;
    for (let j = i; j < i + 3 && j < h.time.length; j++) if ((h.wind_speed_10m[j] ?? -1) > (h.wind_speed_10m[k] ?? -1)) k = j;
    const w = h.wind_speed_10m[k];
    if (w == null || h.temperature_2m[i] == null) return;
    const codes = [0, 1, 2].map((j) => h.weather_code[i + j]).filter((c) => c != null), top = Math.round(w);
    out[t.slice(0, 13)] = { dir: DIRS[Math.round(h.wind_direction_10m[k] / 45) % 8], top, range: (est ? '約' : '') + top, sky: codes.length ? wmo(Math.max(...codes)) : '', t: Math.round(h.temperature_2m[i]), est, om: true };
  });
  return out;
}
const omUrl = (p, model, days) => `${OM}?latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m&models=${model}&wind_speed_unit=ms&timezone=Asia%2FTokyo&cell_selection=sea&forecast_days=${days}`;

const HOURS = [0, 3, 6, 9, 12, 15, 18, 21];
async function forecast(p, full = true) {
  const base = today(), miss = [];
  const [H, jma, ec] = await Promise.all([
    tideSeries(p.st, base, p.off),
    load(`${JMA}jmatile/data/wdist/VPFD/${p.area}.json`).then(jmaSlots).catch(() => { miss.push('jma'); return {}; }),
    full ? load(omUrl(p, 'ecmwf_ifs', 8), 1800e3).then((d) => omSlots(d, true)).catch(() => { miss.push('ec'); return {}; }) : {},
  ]);
  const key = (i, h) => ymd(base + i * 864e5) + 'T' + p2(h);
  // 今日の過ぎた時間と、発表前の明日の分は気象庁の数値モデルで補う
  let msm = {};
  const k0 = Math.floor(nowMin() / 180);
  const need = full ? [0, 1].some((i) => HOURS.some((h) => !jma[key(i, h)])) : !jma[key(0, k0 * 3)];
  if (need) msm = await load(omUrl(p, 'jma_msm', 3), 1800e3).then((d) => omSlots(d, false)).catch(() => { miss.push('msm'); return {}; });
  const turns = turnsOf(H);
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = base + i * 864e5, d = new Date(t);
    const s = HOURS.map((h) => { const k = key(i, h); return jma[k] || (i < 2 && msm[k]) || ec[k] || null; });
    const T = s.filter(Boolean).flatMap((x) => [x.t, x.mx, x.mn]).filter((x) => x != null);
    return { i, mo: d.getUTCMonth() + 1, n: d.getUTCDate(), w: '日月火水木金土'[d.getUTCDay()], name: tideName(t), sun: sunTimes(t, p.lat, p.lon), s, est: i > 1, mx: T.length ? Math.max(...T) : null, mn: T.length ? Math.min(...T) : null };
  });
  const all = H.slice(24, 24 * 8).filter(Number.isFinite), hi = Math.max(...all), lo = Math.min(...all), pad = Math.max(0, (60 - (hi - lo)) / 2);
  return { p, H, turns, days, hi: hi + pad, lo: lo - pad, miss, base };
}

/* ---------- 部品 ---------- */
const arrow = (s, x, y, z) => {
  if (!s || !s.dir) return '';
  const c = s.top >= 10 ? WARN : INK;
  return `<g transform="translate(${x} ${y}) scale(${z / 24}) rotate(${DIRS.indexOf(s.dir) * 45 + 180} 12 12)"><path d="M12 3l6 17-6-4-6 4z" fill="${s.est ? 'none' : c}" stroke="${c}" stroke-width="1.800" stroke-linejoin="round"/></g>`;
};
const CLOUD = 'M7 19a4.500 4.500 0 0 1-.4-8.980A6 6 0 0 1 18 9.600 4.700 4.700 0 0 1 17.500 19z';
const drop = (x) => `<path d="M${x} 18l-.8 2.500" stroke="${ACC}" stroke-width="1.700" stroke-linecap="round"/>`, flake = (x) => `<circle cx="${x}" cy="19.500" r="1.300" fill="#5f9ccf"/>`;
const sky = (name, dark, x, y, z) => {
  const up = `<path d="${CLOUD}" transform="translate(0 -4)" fill="#8794a0"/>`;
  const g = { '晴れ': dark ? '<path d="M19.500 14.500A8 8 0 1 1 10.500 4.500a6.500 6.500 0 0 0 9 10z" fill="#74808c"/>' : '<circle cx="12" cy="12" r="4.500" fill="#c47d10"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M18.400 5.600l-1.400 1.400M7 17l-1.400 1.400" stroke="#c47d10" stroke-width="1.600" stroke-linecap="round"/>',
    'くもり': `<path d="${CLOUD}" fill="#8794a0"/>`, '雨': up + drop(8.5) + drop(12.5) + drop(16.5), '雪': up + flake(8) + flake(12.2) + flake(16.4), '雨か雪': up + drop(9.5) + flake(15) }[name];
  return g ? `<g transform="translate(${x} ${y}) scale(${z / 24})">${g}</g>` : '';
};
const svg = (z, inner) => `<svg width="${z}" height="${z}" viewBox="0 0 ${z} ${z}" aria-hidden="true">${inner}</svg>`;
// 半円の太陽に、日の出は上向き、日の入は下向きの矢印
const sunIcon = (x, y, up) => `<g transform="translate(${x} ${y})" fill="none" stroke="#45515d" stroke-width="1.200" stroke-linecap="round" stroke-linejoin="round"><path d="M.500 11.500h13M3.500 11.500a3.500 3.500 0 0 1 7 0"/><path d="${up ? 'M7 5.500V1M5 3l2-2 2 2' : 'M7 1v4.500M5 3.500l2 2 2-2'}"/></g>`;
const chev = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const curve = (F, i, x, y, step) => { const q = []; for (let k = 0; k <= 1440; k += step) { const v = level(F.H, i * 1440 + k); if (Number.isFinite(v)) q.push(x(k).toFixed(1) + ' ' + y(v).toFixed(1)); } return q.length ? 'M' + q.join('L') : ''; };
const far = (p) => (p.km < 1 ? '' : (p.name === p.stn ? '' : p.stn + 'の潮位、') + p.km + 'km先' + (p.name === p.stn ? 'の潮位' : '') + (p.km >= 20 ? '（目安）' : ''));
const cm = (p, v) => (p.rough ? '約' : '') + v;
const credit = (om) => `<div class="credit">気象庁データを加工${om ? '、<a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo.com</a>' : ''}</div>`;
const alertRow = (F) => (F.miss.length ? `<div class="msg"><span>${F.miss.includes('jma') ? '今日と明日' : F.miss.includes('ec') ? '3日目以降' : '一部の時間'}の予報を取得できませんでした</span><button type="button" data-act="retry">再読み込み</button></div>` : '');

/* ---------- 1日の画面（いま・週間の1日） ---------- */
const CX = (m) => 7 + (m / 1440) * 352;
function detail(F, i, m, isNow) {
  const D = F.days[i], abs = i * 1440 + m, CY = (v) => 66 + ((F.hi - v) / (F.hi - F.lo)) * 120;
  const next = F.turns.find((t) => t.m > abs), at = F.turns.find((t) => t.m === abs), k = Math.min(7, Math.floor(m / 180)), w = D.s[k], left = next ? next.m - abs : 0, v = level(F.H, abs);
  const line = curve(F, i, CX, CY, 10), own = F.turns.filter((t) => t.m >= i * 1440 && t.m < (i + 1) * 1440).map((t) => ({ ...t, d: t.m - i * 1440 }));
  const side = [D.est ? '予報は目安' : '', far(F.p)].filter(Boolean).map(esc).join('<br>');
  const labels = own.filter((t) => Math.abs(t.d - m) > 60).map((t) => {
    const x = CX(t.d), a = x < 36 ? 'start' : x > 330 ? 'end' : 'middle';
    return `<text x="${a === 'start' ? 12 : a === 'end' ? 354 : x}" y="${t.high ? CY(t.v) - 10 : CY(t.v) + 20}" text-anchor="${a}" fill="#45515d">${hm(t.d)}</text>`;
  }).join('');
  const slots = D.s.map((s, n) => {
    const x = 29 + n * 44, tx = (y, t, c, z) => `<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="${z}">${t}</text>`;
    return tx(258, n * 3, SUB, 12) + (s ? arrow(s, x - 9, 276, 18) + tx(313, s.top ?? '–', s.top >= 10 ? WARN : INK, 15) + sky(s.sky, n * 180 + 90 < D.sun.rise || n * 180 + 90 > D.sun.set, x - 12, 334, 24) + tx(387, s.t == null ? '–' : s.t + '°', INK, 15) : tx(313, '–', SUB, 15) + tx(387, '–', SUB, 15));
  }).join('');
  const aria = `${D.mo}月${D.n}日の潮位。` + own.map((t) => (t.high ? '満潮' : '干潮') + hm(t.d) + ' ' + cm(F.p, t.v) + 'センチ').join('、') + `。日の出${hm(D.sun.rise)}、日の入り${hm(D.sun.set)}`;
  const step = (n) => {
    const d = F.days[i + n]; if (!d) return '<span></span>';
    const t = ['今日', '明日'][d.i] || `${d.n}日 ${d.w}`;
    return `<button type="button" class="step" data-go="${d.i}" data-dir="${n}" aria-label="${n > 0 ? '次の日' : '前の日'}、${t}">${n < 0 ? chev('M15 6l-6 6 6 6') : ''}${t}${n > 0 ? chev('M9 6l6 6-6 6') : ''}</button>`;
  };
  // 夜は少し暗く、日の出前と日の入り後の1時間で明るさを移す
  const { rise, set } = D.sun, stop = (x, o) => `<stop offset="${(x / 1440).toFixed(4)}" stop-color="#1d3f63" stop-opacity="${o}"/>`;
  const night = `<defs><linearGradient id="sun">${stop(rise - 60, 0.14)}${stop(rise - 25, 0.08)}${stop(rise, 0)}${stop(set, 0)}${stop(set + 25, 0.08)}${stop(set + 60, 0.14)}</linearGradient><clipPath id="plot"><rect x="7" y="36" width="352" height="190" rx="10"/></clipPath></defs><rect x="7" y="36" width="352" height="190" fill="url(#sun)"/>`;
  const rx = Math.max(54, CX(rise) - 5), sx = Math.min(306, CX(set) + 5);
  const sunText = `${sunIcon(rx - 41, 208, true)}${sunIcon(sx, 208, false)}<g font-size="11" fill="#45515d"><text x="${rx}" y="219" text-anchor="end">${hm(rise)}</text><text x="${sx + 17}" y="219">${hm(set)}</text></g>`;
  const cx = CX(m), cy = CY(v);
  return `<div class="lead"><div class="sub">${next ? (at ? (at.high ? '満潮、次の干潮まで' : '干潮、次の満潮まで') : next.high ? '上げ潮、満潮まで' : '下げ潮、干潮まで') : '潮位の予測がありません'}</div>
<div class="big">${left >= 60 ? Math.floor(left / 60) + '<i>時間</i>' : ''}${next ? (left % 60) + '<i>分</i>' : '–'}</div>
<div class="sub">${next ? hm(next.m) + '　' + cm(F.p, next.v) + ' cm' : '&nbsp;'}</div>
<div class="side sub s">${side}</div></div>
<div class="nums"><div><span class="s sub">${w && w.dir ? w.dir + 'の風' : '風'}</span><b class="${w && w.top >= 10 ? 'warn' : ''}">${w ? w.range : '–'}<i> m/s</i></b></div>
<div><span class="s sub">天気</span><b>${(w && w.sky) || '–'}</b></div><div><span class="s sub">気温</span><b>${w && w.t != null ? w.t + '°' : '–'}</b></div>
<div><span class="s sub">潮位</span><b>${Number.isFinite(v) ? cm(F.p, Math.round(v)) : '–'}<i> cm</i></b></div></div>
<div class="card"><div class="strip">${step(-1)}${isNow && (i > 0 || ui.m !== null) ? `<button type="button" class="back" data-act="reset"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 1.800"/></svg>現在時刻</button>` : ''}${step(1)}</div><div class="chart"><svg viewBox="0 0 366 414" role="img" aria-label="${aria}" font-size="12">
<g clip-path="url(#plot)">${line ? `<path d="${line}L359 226L7 226Z" fill="${SEA}"/>` : ''}${night}</g>${sunText}${line ? `<path d="${line}" fill="none" stroke="${ACC}" stroke-width="2" stroke-linejoin="round"/>` : ''}
<rect x="${8 + k * 44}" y="238" width="42" height="164" rx="10" fill="${BG}"/>
<line x1="${cx}" x2="${cx}" y1="34" y2="226" stroke="${INK}"/>${Number.isFinite(cy) ? `<circle cx="${cx}" cy="${cy}" r="6" fill="${INK}" stroke="#fff" stroke-width="2"/>` : ''}
<text x="${Math.max(24, Math.min(342, cx))}" y="26" text-anchor="middle" fill="${INK}" font-weight="500">${hm(m)}</text>${labels}${slots}</svg>
<input id="scrub" type="range" min="0" max="1439" step="1" value="${m}" aria-label="時刻" aria-valuetext="${hm(m)}"></div></div>${alertRow(F)}${credit(D.s.some((s) => s && s.om))}`;
}
function weekList(F) {
  const y = (v) => 4 + ((F.hi - v) / (F.hi - F.lo)) * 24, x = (m) => (m / 1440) * 74;
  const row = (D) => {
    const S = D.s.filter(Boolean), W = S.filter((s) => s.top != null).sort((a, b) => b.top - a.top)[0], c = (n) => S.filter((s) => s.sky === n).length;
    const name = !S.length ? '' : c('雪') > 1 ? '雪' : c('雨') + c('雨か雪') > 1 ? (c('雨') ? '雨' : '雨か雪') : c('くもり') * 2 >= S.length ? 'くもり' : '晴れ';
    const high = F.turns.filter((t) => t.high && t.m >= D.i * 1440 && t.m < (D.i + 1) * 1440).map((t) => hm(t.m)), line = curve(F, D.i, x, y, 30);
    const wc = D.w === '土' ? ACC : D.w === '日' ? WARN : SUB;
    return `<button type="button" class="row" data-day="${D.i}" aria-label="${D.mo}月${D.n}日 ${D.name} 満潮${high.join('、')}${W ? ` ${W.dir}の風 最大${W.top}メートル` : ''} ${name}">
<span><span style="font-size:17px;line-height:22px">${D.n} <span class="s" style="color:${wc}">${D.w}</span></span><br><span class="s sub">${D.name}</span></span>
<span class="r">${high.slice(0, 2).join('<br>') || '–'}</span>
<svg class="spark" viewBox="0 0 74 36" preserveAspectRatio="none" aria-hidden="true">${line ? `<path d="${line}L74 36L0 36Z" fill="${SEA}"/><path d="${line}" fill="none" stroke="${ACC}" stroke-width="1.500" vector-effect="non-scaling-stroke"/>` : ''}</svg>
<span class="w ${W && W.top >= 10 ? 'warn' : ''}">${W ? svg(16, arrow(W, 0, 0, 16)) + (W.est ? '約' : '') + W.top : '–'}</span>${svg(24, sky(name, false, 0, 0, 24))}
<span class="r">${D.mx == null ? '–' : D.mx + '°'}<br><span class="sub">${D.mn == null ? '' : D.mn + '°'}</span></span></button>`;
  };
  return `<div class="head"><h1>${esc(F.p.name)}</h1><div class="seg" role="group" aria-label="期間"><a href="#week" aria-current="true">7日間</a><a href="#month">1か月</a></div></div>${far(F.p) ? `<div class="s sub mfar">${esc(far(F.p))}</div>` : ''}
<div class="cols s sub"><span></span><span>満潮</span><span></span><span>最大 m/s</span></div><div class="card">${F.days.slice(0, 2).map(row).join('')}</div>
<div class="note s sub">ここから先の予報は目安</div><div class="card">${F.days.slice(2).map(row).join('')}</div>${alertRow(F)}${credit(F.days.some((D) => D.s.some((s) => s && s.om)))}`;
}

/* ---------- 画面の切り替え ---------- */
const ui = { tab: 'now', nowDay: 0, day: null, m: null, dayM: 720, F: null, err: false, pin: null, note: '', q: '' };
let place = store.get('place', null), saved = store.get('saved', []);
const same = (a, b) => a && b && Math.abs(a.lat - b.lat) < 0.002 && Math.abs(a.lon - b.lon) < 0.002;

async function route() {
  const [t, d, name, days] = location.hash.slice(1).split('/');
  if (t === 'month' && d && !(await MONTH.open(d, name, days)) && !place) { location.hash = '#place'; return; }
  ui.month = t === 'month';
  ui.wiki = t === 'wiki' ? d || '' : null;
  if (ui.wiki !== null) { ui.tab = 'wiki'; ui.day = null; }
  else if (!place) { ui.tab = 'place'; ui.day = null; }
  else { ui.tab = ui.month ? 'week' : ['now', 'week', 'place'].includes(t) ? t : 'now'; ui.day = ui.tab === 'week' && /^[0-6]$/.test(d || '') ? +d : null; }
  render(); scrollTo(0, 0);
  if (ui.tab === 'place') openPlace(); else if (ui.tab !== 'wiki') refresh();
}
function render() {
  for (const t of ['now', 'week', 'place', 'wiki']) $(t).hidden = ui.tab !== t;
  for (const t of ['now', 'week']) if (ui.tab !== t) $(t).textContent = '';
  document.querySelectorAll('nav a').forEach((a) => { if (a.hash === '#' + ui.tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (ui.tab === 'place') return;
  if (ui.tab === 'wiki') { $('wiki').innerHTML = (ui.wiki && WIKI.page(ui.wiki, place, today())) || WIKI.list(); return; }
  if (ui.tab === 'week' && ui.month) { MONTH.draw(); return; }
  const el = $(ui.tab), F = ui.F, focus = document.activeElement?.id === 'scrub';
  if (!F) { el.innerHTML = `<div class="head"><h1>${esc(place.name)}</h1></div>` + (ui.err ? '<div class="msg"><span>データを取得できませんでした</span><button type="button" data-act="retry">再読み込み</button></div>' : '<div class="msg" role="status">読み込んでいます</div>'); return; }
  if (ui.tab === 'now') { const D = F.days[ui.nowDay]; el.innerHTML = `<div class="head"><h1>${esc(F.p.name)}</h1><span class="sub">${D.mo}月${D.n}日 ${D.w}　${D.name}</span></div>` + detail(F, ui.nowDay, ui.m ?? nowMin(), true); }
  else if (ui.day === null) el.innerHTML = weekList(F);
  else {
    const i = ui.day, D = F.days[i];
    el.innerHTML = `<div class="head day"><button type="button" class="ib" data-act="close" aria-label="週間に戻る">${chev('M15 5l-7 7 7 7')}</button><h1>${D.mo}月${D.n}日 ${D.w}<span class="sub">${D.name}</span></h1><span class="ib"></span></div>` + detail(F, i, ui.dayM, false);
  }
  if (focus) $('scrub')?.focus();
}
let seq = 0;
async function refresh() {
  if (!place) return;
  if (ui.tab === 'week' && ui.month) { MONTH.refresh(); return; }
  const n = ++seq, p = place;
  if (ui.F && (ui.F.p !== p || ui.F.base !== today())) { ui.F = null; ui.m = null; ui.nowDay = 0; render(); }
  ui.err = false;
  try { const F = await forecast(p); if (n !== seq) return; ui.F = F; } catch (e) { if (n !== seq) return; ui.err = true; }
  render();
}
function choose(p) { place = p; store.set('place', p); ui.F = null; ui.m = null; ui.nowDay = 0; ui.day = null; ui.q = ''; $('q').value = ''; if (location.hash === '#now') route(); else location.hash = '#now'; }

document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const { act, day, go } = b.dataset;
  if (act === 'retry') { ui.err = false; mem.clear(); if (!ui.F) render(); refresh(); }
  else if (act === 'reset') { ui.m = null; ui.nowDay = 0; render(); }
  else if (act === 'close') location.hash = '#week';
  else if (day !== undefined) { ui.dayM = +day === 0 ? nowMin() : 720; location.hash = '#week/' + day; }
  else if (go !== undefined) {
    if (ui.tab === 'now') { ui.nowDay = +go; if (ui.m === null && +go > 0) ui.m = Math.min(1380, Math.round(nowMin() / 60) * 60); }
    else { history.replaceState(null, '', '#week/' + go); ui.day = +go; }
    render();
    const V = $(ui.tab); (V.querySelector(`[data-dir="${b.dataset.dir}"]`) || V.querySelector('.step'))?.focus({ preventScroll: true });
  }
});
const setM = (m) => { if (ui.tab === 'now') ui.m = m; else ui.dayM = m; render(); };
// 選べる時刻は、1時間ごとと、その日の満潮・干潮
function stops() {
  const i = ui.tab === 'now' ? ui.nowDay : ui.day, t = ui.F.turns.filter((x) => x.m >= i * 1440 && x.m < (i + 1) * 1440).map((x) => x.m - i * 1440);
  return { turns: t, all: [...new Set([...Array.from({ length: 24 }, (_, h) => h * 60), ...t])].sort((a, b) => a - b) };
}
const nearest = (list, m) => list.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
let dragging = null;
function scrubAt(e) {
  const c = $(ui.tab).querySelector('.chart'), r = c && c.getBoundingClientRect();
  if (!r || !r.width || !ui.F) return;
  const m = Math.max(0, Math.min(1439, (((e.clientX - r.left) / r.width) * 366 - 7) / 352 * 1440)), S = stops();
  if (dragging.low) { setM(Math.floor(m / 180) * 180); return; } // 下の表は押した列の時刻
  const t = S.turns.length ? nearest(S.turns, m) : null;
  setM(t !== null && Math.abs(t - m) <= 36 ? t : nearest(S.all, m));
}
document.addEventListener('pointerdown', (e) => {
  const c = e.target.closest('.chart');
  if (!c || !e.isPrimary || e.button !== 0) return;
  const r = c.getBoundingClientRect(), view = c.closest('main');
  dragging = { low: (e.clientY - r.top) / r.height > 232 / 414 };
  view.setPointerCapture(e.pointerId); // グラフは描き直すので、残り続ける親で受ける
  if (e.pointerType === 'mouse') { e.preventDefault(); scrubAt(e); }
});
document.addEventListener('pointermove', (e) => { if (dragging && e.isPrimary) scrubAt(e); });
document.addEventListener('pointerup', (e) => { if (dragging && e.isPrimary) scrubAt(e); dragging = null; });
document.addEventListener('pointercancel', () => { dragging = null; });
document.addEventListener('input', (e) => {
  if (e.target.id !== 'scrub') return;
  const v = +e.target.value, m = ui.tab === 'now' ? ui.m ?? nowMin() : ui.dayM, all = stops().all;
  setM(v === m + 1 ? all.find((x) => x > m) ?? m : v === m - 1 ? all.filter((x) => x < m).pop() ?? m : nearest(all, v));
});

/* ---------- 場所 ---------- */
let geo = null, cat = null, cam = null, raf = 0;
const RAD = Math.PI / 180, mx = (lon) => lon * RAD, my = (lat) => -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const dist = (a, b, c, d) => { const x = (d - b) * Math.cos(((a + c) / 2) * RAD), y = c - a; return Math.hypot(x, y) * 111.2; };
async function catalog() {
  if (!cat) cat = await load('places.json', 1e12);
  if (!geo) {
    const g = await load('map.json', 1e12);
    geo = g.map(([code, rings]) => ({ code, rings: rings.map((q) => { const pts = []; let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; pts.push([x / 1000, y / 1000]); } return pts; }) }));
    for (const a of geo) {
      const p = a.path = new Path2D(), b = a.box = [Infinity, Infinity, -Infinity, -Infinity];
      for (const r of a.rings) { r.forEach(([x, y], i) => { const X = mx(x) * 1000, Y = my(y) * 1000; if (i) p.lineTo(X, Y); else p.moveTo(X, Y); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }); p.closePath(); }
    }
  }
}
function areaAt(lat, lon) {
  const use = geo.filter((a) => a.code !== 'hoppo');
  for (const a of use) {
    if (lon < a.box[0] || lon > a.box[2] || lat < a.box[1] || lat > a.box[3]) continue;
    let inside = false;
    for (const r of a.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside; }
    if (inside) return a.code;
  }
  let best = null, bd = Infinity;
  const c = Math.cos(lat * RAD);
  for (const a of use) for (const r of a.rings) for (const [x, y] of r) { const d = ((x - lon) * c) ** 2 + (y - lat) ** 2; if (d < bd) { bd = d; best = a.code; } }
  return best;
}
function makePlace(lat, lon, name) {
  let b = null, bd = Infinity;
  for (const s of cat.ports) { const d = dist(lat, lon, s[3], s[4]); if (d < bd) { bd = d; b = s; } }
  // 観測地点から離れた場所は、近い市区町村の名前で見分けられるようにする
  if (!name && bd >= 3) { let c = null, cd = 25; for (const q of cat.cities) { const d = dist(lat, lon, q[3], q[4]); if (d < cd) { cd = d; c = q; } } if (c) name = c[0] + '付近'; }
  return { name: name || b[1], lat: +lat.toFixed(4), lon: +lon.toFixed(4), st: b[0], stn: b[1], off: b[5], rough: b[6], km: Math.round(bd), area: areaAt(lat, lon) };
}
async function openPlace() {
  sheet();
  try { await catalog(); } catch (e) { ui.note = '地図を読み込めませんでした'; sheet(); return; }
  if (ui.tab !== 'place') return;
  if (!ui.pin && place) ui.pin = place;
  size(); sheet(); fillSaved();
}
const cv = $('map'), cx2 = cv.getContext('2d');
let VW = 0, VH = 0;
const minZ = () => Math.min(VW / 0.36, VH / 0.42), maxZ = 90000;
function size() {
  const r = cv.getBoundingClientRect(), k = devicePixelRatio || 1;
  if (!r.width) return;
  VW = r.width; VH = r.height; cv.width = Math.round(VW * k); cv.height = Math.round(VH * k);
  if (!cam) { if (ui.pin) focusOn(ui.pin); else cam = { x: mx(136.5), y: my(37.2), z: minZ() * 1.15 }; }
  draw();
}
const focusOn = (p, z = 22000) => { cam = { x: mx(p.lon), y: my(p.lat) - 20 / z, z }; };
const toPx = (lat, lon) => [(mx(lon) - cam.x) * cam.z + VW / 2, (my(lat) - cam.y) * cam.z + VH / 2];
function toGeo(x, y) { const X = (x - VW / 2) / cam.z + cam.x, Y = (y - VH / 2) / cam.z + cam.y; return [(2 * Math.atan(Math.exp(-Y)) - Math.PI / 2) / RAD, X / RAD]; }
function draw() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    if (!cam || !geo) return;
    const c = cx2, k = devicePixelRatio || 1, z = cam.z / 1000;
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#dbe8f2'; c.fillRect(0, 0, VW, VH);
    c.setTransform(k * z, 0, 0, k * z, k * (VW / 2 - cam.x * cam.z), k * (VH / 2 - cam.y * cam.z));
    c.fillStyle = c.strokeStyle = '#f8f9fa'; c.lineWidth = 0.8 / z;
    const [n, w] = toGeo(0, 0), [s, e] = toGeo(VW, VH);
    for (const a of geo) if (a.box[0] < e && a.box[2] > w && a.box[1] < n && a.box[3] > s) { c.fill(a.path, 'evenodd'); c.stroke(a.path); }
    c.setTransform(k, 0, 0, k, 0, 0);
    const near = cam.z > 9000, boxes = [];
    let P = null;
    if (ui.pin) {
      P = toPx(ui.pin.lat, ui.pin.lon); boxes.push([P[0] - 12, P[1] - 32, P[0] + 12, P[1] + 4]);
      const st = cat.ports.find((q) => q[0] === ui.pin.st), Q = toPx(st[3], st[4]);
      c.strokeStyle = INK; c.lineWidth = 1.5; c.lineCap = 'round'; c.setLineDash([1, 4]); c.beginPath(); c.moveTo(...P); c.lineTo(...Q); c.stroke(); c.setLineDash([]);
    }
    c.font = '12px Inter, "Noto Sans JP", "Hiragino Sans", sans-serif'; c.textBaseline = 'middle';
    const on = cat.ports.map((q) => [q, ...toPx(q[3], q[4])]).filter(([, x, y]) => x > -20 && x < VW + 20 && y > -20 && y < VH + 20);
    for (const [, x, y] of on) { c.beginPath(); c.arc(x, y, near ? 4 : 2.5, 0, 7); c.fillStyle = ACC; c.fill(); if (near) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); } boxes.push([x - 5, y - 5, x + 5, y + 5]); }
    if (near) for (const [q, x, y] of on) {
      const t = c.measureText(q[1]).width, hit = (b, own) => boxes.some((o) => o !== own && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      for (const x0 of [x + 9, x - 9 - t]) { const b = [x0, y - 8, x0 + t, y + 8]; if (x0 > 2 && x0 + t < VW - 2 && !hit(b)) { boxes.push(b); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = 'rgba(248,249,250,.8)'; c.strokeText(q[1], x0, y); c.fillStyle = INK; c.fillText(q[1], x0, y); break; } }
    }
    if (P) { c.save(); c.translate(...P); const p = new Path2D('M0 0C-4-7-10-12-10-20a10 10 0 0 1 20 0C10-12 4-7 0 0z'); c.fillStyle = INK; c.fill(p); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(p); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -20, 3.5, 0, 7); c.fill(); c.restore(); }
  });
}
const clampCam = () => { cam.z = Math.max(minZ(), Math.min(maxZ, cam.z)); cam.x = Math.max(mx(122), Math.min(mx(155), cam.x)); cam.y = Math.max(my(46.5), Math.min(my(23), cam.y)); };
function zoomAt(x, y, f) { const X = (x - VW / 2) / cam.z + cam.x, Y = (y - VH / 2) / cam.z + cam.y; cam.z = Math.max(minZ(), Math.min(maxZ, cam.z * f)); cam.x = X - (x - VW / 2) / cam.z; cam.y = Y - (y - VH / 2) / cam.z; clampCam(); draw(); }
const pts = new Map(); let moved = 0;
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); if (!pts.size) moved = 0; pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size > 1) moved = 99; $('q').blur(); });
cv.addEventListener('pointermove', (e) => {
  const o = pts.get(e.pointerId); if (!o || !cam) return;
  const n = [e.offsetX, e.offsetY], other = [...pts].find(([id]) => id !== e.pointerId)?.[1];
  if (other) zoomAt((n[0] + other[0]) / 2, (n[1] + other[1]) / 2, Math.hypot(n[0] - other[0], n[1] - other[1]) / Math.max(1, Math.hypot(o[0] - other[0], o[1] - other[1])));
  const s = other ? 0.5 : 1; moved += Math.hypot(n[0] - o[0], n[1] - o[1]);
  if (moved > 6) { cam.x -= ((n[0] - o[0]) * s) / cam.z; cam.y -= ((n[1] - o[1]) * s) / cam.z; clampCam(); draw(); }
  pts.set(e.pointerId, n);
});
const up = (e) => {
  if (!pts.delete(e.pointerId) || pts.size || e.type === 'pointercancel' || moved > 6 || !cam || !cat) return;
  const near = cat.ports.map((q) => [q, Math.hypot(toPx(q[3], q[4])[0] - e.offsetX, toPx(q[3], q[4])[1] - e.offsetY)]).sort((a, b) => a[1] - b[1])[0];
  const [lat, lon] = near[1] < 14 ? [near[0][3], near[0][4]] : toGeo(e.offsetX, e.offsetY);
  pinTo(makePlace(lat, lon), false);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (cam) zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.002)); }, { passive: false });
addEventListener('resize', () => { if (ui.tab === 'place') size(); });
function pinTo(p, focus) { ui.pin = p; ui.note = ''; ui.q = ''; $('q').value = ''; if (focus) focusOn(p); else if (cam.z < 9000) focusOn(p, 14000); draw(); sheet(); fillSaved(); }

const star = (on) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" aria-hidden="true"><path d="M6.500 4h11v16L12 15.800 6.500 20z"/></svg>`;
const norm = (s) => s.normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/\s/g, '');
let hits = [];
function sheet() {
  const el = $('sheet'), q = norm(ui.q);
  if (q) {
    if (!cat) { el.innerHTML = '<div class="s sub">読み込んでいます</div>'; return; }
    const rank = (n, k) => (n === q ? 0 : n.startsWith(q) || (k && k.startsWith(q)) ? 1 : n.includes(q) || (k && k.includes(q)) ? 2 : 9);
    hits = [...cat.ports.map((s) => ({ n: s[1], sub: s[2], lat: s[3], lon: s[4], r: Math.min(rank(s[1]), s[2].startsWith(q) ? 3 : 9) })), ...cat.cities.map((c) => ({ n: c[0], sub: c[2], lat: c[3], lon: c[4], r: rank(c[0], c[1]) + 0.5 }))].filter((h) => h.r < 9).sort((a, b) => a.r - b.r);
    el.innerHTML = `<div class="s sub" style="margin-bottom:8px">${hits.length ? hits.length + '件' : '見つかりません'}</div>` + hits.slice(0, 50).map((h, i) => `<button type="button" class="li" data-hit="${i}"><span class="n">${esc(h.n)}</span><span class="sub">${esc(h.sub)}</span></button>`).join('');
    return;
  }
  const p = ui.pin, on = p && saved.some((s) => same(s, p));
  el.innerHTML = `<div class="pick"><div><h1>${p ? esc(p.name) : '場所を選んでください'}</h1><div class="s sub">${esc(ui.note || (p ? far(p) : '現在地、検索、地図から選べます'))}</div></div>${p ? `<button type="button" class="ib" data-save aria-pressed="${on}" aria-label="保存">${star(on)}</button><button type="button" class="go" data-see>見る</button>` : ''}</div>`
    + (saved.length ? '<h2>保存した場所</h2>' + saved.map((s, i) => `<button type="button" class="li" data-saved="${i}"><span class="n">${esc(s.name)}</span><span class="t" id="sv-t${i}"></span><span class="w" id="sv-w${i}"></span></button>`).join('') : '');
}
let fillN = 0;
function fillSaved() {
  const n = ++fillN, m = nowMin();
  saved.forEach(async (s, i) => {
    try {
      const F = await forecast(s, false), t = F.turns.find((x) => x.m > m), w = F.days[0].s[Math.floor(m / 180)];
      if (n !== fillN || !$('sv-t' + i)) return;
      $('sv-t' + i).textContent = t ? (t.high ? '満潮 ' : '干潮 ') + hm(t.m) : '';
      $('sv-w' + i).innerHTML = w ? svg(16, arrow(w, 0, 0, 16)) + (w.top ?? '–') : ''; $('sv-w' + i).classList.toggle('warn', !!w && w.top >= 10);
    } catch (e) { /* 取得できない行は空のままにする */ }
  });
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.hit !== undefined) { const h = hits[+d.hit], p = makePlace(h.lat, h.lon, h.n); ui.pin = p; focusOn(p); choose(p); }
  else if (d.saved !== undefined) { ui.pin = saved[+d.saved]; focusOn(ui.pin); choose(ui.pin); }
  else if ('see' in d) choose(ui.pin);
  else if ('save' in d) { saved = saved.some((s) => same(s, ui.pin)) ? saved.filter((s) => !same(s, ui.pin)) : [ui.pin, ...saved]; store.set('saved', saved); sheet(); fillSaved(); }
});
$('q').addEventListener('input', (e) => { ui.q = e.target.value; sheet(); if (!norm(ui.q)) fillSaved(); });
$('here').addEventListener('click', () => {
  const say = (t) => { ui.note = t; ui.q = ''; $('q').value = ''; sheet(); fillSaved(); };
  if (!navigator.geolocation) { say('この端末では現在地を使えません'); return; }
  say('現在地を確認しています');
  navigator.geolocation.getCurrentPosition(async (g) => {
    try { await catalog(); } catch (e) { say('地図を読み込めませんでした'); return; }
    const { latitude: a, longitude: o } = g.coords;
    if (a < 23 || a > 46.5 || o < 122 || o > 155) { say('国内の場所だけに対応しています'); return; }
    pinTo(makePlace(a, o), true);
  }, (e) => say(e.code === 1 ? '位置情報の利用が許可されていません' : '現在地を取得できませんでした'), { timeout: 15000, maximumAge: 300000 });
});

/* ---------- 起動 ---------- */
addEventListener('hashchange', route);
// 「いま」を開いたままタブを押したら、今日の現在時刻に戻す
document.querySelector('nav a[href="#now"]').addEventListener('click', () => { ui.m = null; ui.nowDay = 0; if (ui.tab === 'now' && place) render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ui.tab !== 'place' && ui.tab !== 'wiki') { render(); refresh(); } });
setInterval(() => { if (document.hidden || dragging || ui.tab === 'place' || ui.tab === 'wiki') return; if (ui.tab === 'week' && ui.month) refresh(); else if (ui.F && ui.F.base !== today()) refresh(); else if (ui.tab === 'now' && ui.m === null && ui.nowDay === 0) render(); }, 60000);
document.fonts?.ready.then(draw);
document.addEventListener('DOMContentLoaded', route);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
