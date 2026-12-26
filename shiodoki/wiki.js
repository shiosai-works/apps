'use strict';
/* しおWiki の記事と図。app.js から wikiList() / wikiPage() を呼ぶ */
const WIKI = (() => {
  const ink = '#17212b', sub = '#45515d', acc = '#1c66a3', sea = '#e3eef7';
  const T = (x, y, t, a = 'middle', c = sub, w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" font-weight="${w}">${t}</text>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="${ink}" stroke="#fff" stroke-width="2"/>`;
  const plot = (f, n = 120) => 'M' + Array.from({ length: n + 1 }, (_, i) => { const x = 14 + (i / n) * 338; return x.toFixed(1) + ' ' + f((x - 14) / 338).toFixed(1); }).join('L');
  const water = (f, n) => `<path d="${plot(f, n)}L352 156L14 156Z" fill="${sea}"/><path d="${plot(f, n)}" fill="none" stroke="${acc}" stroke-width="2" stroke-linejoin="round"/>`;
  const fig = (label, inner) => `<div class="card fig"><svg viewBox="0 0 366 170" role="img" aria-label="${label}" font-size="12">${inner}</svg></div>`;
  const day = (u) => 88 - 38 * Math.sin((u * 2 - 0.05) * 2 * Math.PI - Math.PI / 2); // 1日2回の満ち引き
  const X = (u) => 14 + u * 338, tops = [0.275, 0.775], lows = [0.025, 0.525];
  const light = (id) => `<defs><linearGradient id="${id}"><stop offset=".19" stop-color="#1d3f63" stop-opacity=".16"/><stop offset=".27" stop-color="#1d3f63" stop-opacity="0"/><stop offset=".73" stop-color="#1d3f63" stop-opacity="0"/><stop offset=".81" stop-color="#1d3f63" stop-opacity=".16"/></linearGradient></defs><rect x="14" y="16" width="338" height="104" rx="10" fill="#f6fafd"/><rect x="14" y="16" width="338" height="104" rx="10" fill="url(#${id})"/>`;
  const sun = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#c47d10"/>`;
  const wind = (x, r, c, a, b) => `<g transform="translate(${x - 14} 34) scale(1.170) rotate(${r} 12 12)"><path d="M12 3l6 17-6-4-6 4z" fill="${c}" stroke="${c}" stroke-width="1.800" stroke-linejoin="round"/></g>${T(x, 92, a, 'middle', c)}${T(x, 116, b)}`;

  const items = [
    { id: 'tide', group: '潮', title: '満潮と干潮', lead: '海面がいちばん高い時と低い時',
      fig: () => fig('1日の潮位の変化。満潮と干潮が2回ずつある', water(day) + tops.map((u) => dot(X(u), day(u)) + T(X(u), day(u) - 14, '満潮')).join('') + [lows[1]].map((u) => dot(X(u), day(u)) + T(X(u), day(u) + 22, '干潮')).join('')),
      body: ['海面の高さは、月と太陽の引力などの働きで、約半日の周期で上下します。いちばん高くなった時が満潮、いちばん低くなった時が干潮です。', '多くの場所で、1日に2回ずつあります。時刻は毎日およそ50分ずつ遅れていきます。日本海側は差が小さく、1日1回ずつの日もあります。'],
      fish: ['満潮の前後は岸の近くまで水深が増え、魚が寄りやすいといわれます。堤防や岸からの釣りで目安になる時間です。', '干潮の前後は浅くなりますが、ふだん隠れている岩や海底の形を確かめられます。'] },
    { id: 'flow', group: '潮', title: '上げ潮・下げ潮・潮止まり', lead: '潮が動く時間と、止まる時間',
      fig: () => fig('干潮から満潮までが上げ潮、満潮から干潮までが下げ潮。境目が潮止まり', water(day) + [lows[1], ...tops].map((u) => dot(X(u), day(u))).join('') + T(X(0.275), 34, '潮止まり') + T(X(0.775), 34, '潮止まり') + T(X(0.525), 148, '潮止まり') + T(X(0.405), 80, '下げ潮', 'start', acc) + T(X(0.645), 80, '上げ潮', 'end', acc)),
      body: ['干潮から満潮へ、海面が上がっていく間が上げ潮です。満潮から干潮へ、下がっていく間が下げ潮です。', '満潮と干潮の前後は、流れがゆるみます。これを潮止まりと呼びます。流れが止まる時刻は、場所によって満潮・干潮の時刻とずれることがあります。'],
      fish: ['潮が動くとプランクトンや小魚が流され、それを追う魚がよく食べるようになるといわれます。', '狙い目とされるのは、潮が動き始めた時と、止まる少し前です。潮止まりは食いが落ちやすいので、休憩や仕掛けの準備に向いています。'] },
    { id: 'name', group: '潮', title: '潮の種類', lead: '大潮・中潮・小潮・長潮・若潮',
      fig: () => { const A = (u) => 11 + 27 * (0.5 + 0.5 * Math.cos((u - 0.07) * 2 * Math.PI / 0.985)); return fig('大潮から小潮へ差が小さくなり、長潮、若潮をへて大潮へ戻る', water((u) => 84 - A(u) * Math.sin(u * 15 * 1.93 * 2 * Math.PI), 700) + [[0.09, '大潮'], [0.29, '中潮'], [0.47, '小潮'], [0.6, '長潮'], [0.71, '若潮'], [0.82, '中潮'], [0.94, '大潮']].map(([u, t]) => T(X(u), 26, t)).join('') + T(183, 150, '約15日')); },
      body: ['満潮と干潮の差は、月の満ち欠けに合わせて約15日の周期で変わります。', '<b>大潮</b>　新月と満月のころ。差がいちばん大きい。', '<b>中潮</b>　大潮と小潮の間。差は中くらい。', '<b>小潮</b>　半月のころ。差が小さい。', '<b>長潮</b>　小潮の終わり。動きがとてもゆるやか。', '<b>若潮</b>　長潮の翌日ごろ。ここから差が大きくなっていく。', '区切り方は暦によって違い、1日ほどずれることがあります。'],
      now: (p, t) => `今日は${tideName(t)}`,
      fish: ['大潮と中潮は潮がよく動き、魚の食いが立ちやすいといわれます。中潮は流れが速すぎず、釣りやすい日とされます。', '小潮と長潮は動きが少なく、食いは控えめとされます。流れがゆるいぶん、仕掛けは落ち着かせやすくなります。', '大潮の日は潮位が大きく変わります。磯や干潟では、帰り道が水につかる前に戻ってください。'] },
    { id: 'level', group: '潮', title: '潮位', lead: '基準の面から測った海面の高さ',
      fig: () => fig('潮位は基準面から海面までの高さ', water((u) => 74 - 14 * Math.sin(u * 2 * Math.PI)) + `<path d="M14 134H352" stroke="${sub}" stroke-dasharray="4 4"/><path d="M183 78V130M179 84l4-6 4 6M179 124l4 6 4-6" fill="none" stroke="${ink}" stroke-width="1.500"/>` + T(194, 110, '潮位', 'start', ink) + T(20, 150, '基準面（0 cm）', 'start')),
      body: ['その土地の基準面を0として、海面の高さをcmで表したものです。基準面より低くなるとマイナスになります。水深そのものではありません。', 'しおどきの潮位は、月と太陽の動きから計算した予測です。気圧が低い日や風が強い日は、実際の海面が予測とずれます。'],
      fish: ['同じ釣り場で「何cmの時に釣れたか」を覚えておくと、次に行く時間を選びやすくなります。', '台風や低気圧が近い日は、予測より高くなることがあります。低い堤防や磯では特に注意してください。'] },
    { id: 'sun', group: '時間', title: '日の出・日の入', lead: '太陽の上の端が、地平線にかかる時刻',
      fig: () => fig('日の出の前と日の入の後は暗く、間が昼', light('wl1') + `<path d="M14 120H352" stroke="${acc}" stroke-width="2"/><path d="M105 120A78 78 0 0 1 261 120" fill="none" stroke="#c47d10" stroke-dasharray="3 5"/>` + sun(105, 120) + sun(183, 42) + sun(261, 120) + T(105, 146, '日の出') + T(261, 146, '日の入')),
      body: ['太陽の上の端が地平線に見え始める時が日の出、見えなくなる時が日の入です。季節と場所で変わります。', '日の出の前と日の入の後にも、30分ほど薄明るい時間があります。しおどきのグラフは、この移り変わりを背景の明るさで表し、下の端に時刻を出しています。'],
      now: (p, t) => { if (!p) return ''; const s = sunTimes(t, p.lat, p.lon); return `${esc(p.name)}の今日　日の出 ${hm(s.rise)}　日の入 ${hm(s.set)}`; },
      fish: ['明るさが変わる前後は、魚の動きが変わる時間です。くわしくは「朝まずめ・夕まずめ」へ。', '暗いうちの移動は、ライトとライフジャケットを忘れずに。帰りは日の入より前に片付けを始めると安心です。'] },
    { id: 'mazume', group: '時間', title: '朝まずめ・夕まずめ', lead: '日の出と日の入の前後、魚がよく食べる時間',
      fig: () => fig('日の出の前後が朝まずめ、日の入の前後が夕まずめ', light('wl2') + [[105, '朝まずめ', '日の出'], [261, '夕まずめ', '日の入']].map(([x, a, b]) => `<rect x="${x - 34}" y="16" width="68" height="104" fill="#e9b04a" fill-opacity=".28"/><path d="M${x} 16V120" stroke="#8a5a08" stroke-dasharray="3 4"/>` + T(x, 72, a, 'middle', ink, 500).replace('<text', '<text stroke="#fbf0da" stroke-width="4" paint-order="stroke"') + T(x, 142, b)).join('')),
      body: ['日の出の前後が朝まずめ、日の入の前後が夕まずめです。はっきりした決まりはなく、前後1時間ほどを指すことが多い言葉です。'],
      now: (p, t) => { if (!p) return ''; const s = sunTimes(t, p.lat, p.lon); return `${esc(p.name)}の今日　朝 ${hm(s.rise - 60)}–${hm(s.rise + 60)}　夕 ${hm(s.set - 60)}–${hm(s.set + 60)}`; },
      fish: ['昼に動く魚と夜に動く魚が入れ替わり、多くの魚がエサを食べる時間といわれます。1日の中でも特に期待できる時間です。', 'まずめと潮が動く時間が重なる日は、さらに狙い目とされます。「週間」で日を選ぶと、グラフで重なりを確かめられます。'] },
    { id: 'wind', group: '風と波', title: '風の見方', lead: '矢印の向きと、強さの目安',
      fig: () => fig('風の矢印の例。5メートル、8メートル、12メートル', wind(76, 135, ink, '5 m/s', '北西の風') + wind(183, 180, ink, '8 m/s', '北の風') + wind(290, 90, '#ad4b08', '12 m/s', '西の風')),
      body: ['矢印は、風が吹いていく向きを指します。「北の風」は北から吹く風なので、矢印は下（南）を向きます。', 'しおどきでは、10 m/s以上をオレンジで示します。気象庁が「やや強い風」と呼び、風に向かって歩きにくくなる強さです。', '3日目以降の白抜きの矢印と「約」は、目安の予報を表します。'],
      fish: ['風が強いほど、仕掛けが流され、アタリも分かりにくくなります。背中から風を受ける場所を選ぶと投げやすくなります。', '海から岸へ吹く風は、波を高くします。無理をせず、強い風の日は見送ってください。'] },
    { id: 'wave', group: '風と波', title: '風波とうねり', lead: 'その場の風が立てる波と、遠くから届く波',
      fig: () => {
        const chop = (u) => { const h = 9 + 5 * Math.sin(u * 17) + 3 * Math.sin(u * 41 + 1); return 60 - h * (1 - 1.7 * Math.abs(Math.sin(u * 15 * Math.PI))); }, swell = (u) => 124 - 13 * Math.sin(u * 5 * Math.PI + 0.6);
        const band = (f, y) => `<path d="${plot(f, 480)}L352 ${y}L14 ${y}Z" fill="${sea}"/><path d="${plot(f, 480)}" fill="none" stroke="${acc}" stroke-width="2" stroke-linejoin="round"/>`;
        return fig('風波はとがって間隔が短く、うねりは丸く間隔が長い', band(chop, 82) + band(swell, 156) + T(14, 26, '風波', 'start', ink) + T(14, 104, 'うねり', 'start', ink) + `<path d="M278 22h44M316 17l6 5-6 5" fill="none" stroke="${sub}" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/>` + T(270, 26, '風', 'end'));
      },
      body: ['<b>風波</b>　その場で吹いている風が立てる波です。形はとがって不規則で、間隔が短く、風が強いと白波が立ちます。', '<b>うねり</b>　風がやんだ後や、風の吹いていない海まで伝わってきた波です。形は丸く規則的で、間隔が長くなります。', '夏の土用波は、遠い台風から届くうねりです。台風より数日早く着くこともあります。', '予報の「波の高さ」は、高いほうから3分の1の波の平均です。100回に1回ほど、その1.5倍の波が来ます。'],
      fish: ['適度な波は魚の警戒心をゆるめ、小魚を岸に寄せるといわれます。荒れて底が濁ると、食いが落ちることもあります。', 'うねりは、風が弱く穏やかに見える日にも届きます。浅い岸の近くで急に高くなるため、磯や堤防では特に危険です。', '釣り場に着いたら、しばらく波を見てから入ってください。しおどきに波の予報はないので、<a href="https://www.jma.go.jp/bosai/umimesh/" target="_blank" rel="noopener">気象庁の海上分布予報</a>も確かめてください。'] },
  ];
  const back = chev('M15 5l-7 7 7 7');
  const list = () => '<div class="head"><h1>しおWiki</h1></div>' + ['潮', '時間', '風と波'].map((g) => `<h2 class="note s sub">${g}</h2><div class="card">${items.filter((x) => x.group === g).map((x) => `<a class="wl" href="#wiki/${x.id}"><span><span class="wt">${x.title}</span><span class="s sub">${x.lead}</span></span>${chev('M9 6l6 6-6 6')}</a>`).join('')}</div>`).join('')
    + '<div class="credit">参考：<a href="https://ds.data.jma.go.jp/gmd/kaiyou/db/tide/knowledge/tide/choseki.html" target="_blank" rel="noopener">気象庁</a>、<a href="https://eco.mtk.nao.ac.jp/koyomi/wiki/" target="_blank" rel="noopener">国立天文台</a>、<a href="https://fish.shimano.com/ja-JP/content/beginners/fishing/timing/index" target="_blank" rel="noopener">シマノ</a></div>';
  const page = (id, place, t) => {
    const x = items.find((a) => a.id === id); if (!x) return null;
    const now = x.now ? x.now(place, t) : '';
    return `<div class="head day"><a class="ib" href="#wiki" aria-label="しおWikiの一覧に戻る">${back}</a><h1>${x.title}</h1><span class="ib"></span></div>${x.fig()}<div class="art">${now ? `<p class="today">${now}</p>` : ''}${x.body.map((b) => `<p>${b}</p>`).join('')}<h2>釣りでは</h2>${x.fish.map((b) => `<p>${b}</p>`).join('')}</div>`;
  };
  return { list, page };
})();
