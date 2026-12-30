// 音声認識の文字を数（0〜99）に直す。数と読めないときは null
{
  const KETA = { ぜろ: 0, れい: 0, いち: 1, に: 2, さん: 3, し: 4, よん: 4, よ: 4, ご: 5, ろく: 6, しち: 7, なな: 7, はち: 8, く: 9, きゅう: 9, きゅー: 9 };
  const KANJI = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  // 数を言ったのに別の言葉の漢字になりやすいもの
  const ONAJI = { 位置: 1, 壱: 1, 荷: 2, 似: 2, 弐: 2, 山: 3, 産: 3, 参: 3, 死: 4, 詩: 4, 師: 4, 後: 5, 語: 5, 碁: 5, 御: 5, 録: 6, 質: 7, 鉢: 8, 蜂: 8, 苦: 9, 句: 9, 区: 9, 急: 9, 球: 9, 銃: 10, 住: 10, 重: 10, 獣: 10 };
  const k = Object.keys(KETA).sort((a, b) => b.length - a.length).join('|');
  const YOMI = new RegExp(`^(${k})?(じゅう|じゅー|じゅっ|とお)(${k})?$`);
  window.suuji = (text) => {
    let s = String(text ?? '').normalize('NFKC').trim().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
    s = s.replace(/[。、.,!?！？「」]/g, '').replace(/(です|だよ|だ|かな|よね|ね)$/, '').trim();
    const wake = s.match(/^([1-9])0\s+([1-9])$/); // 「10 5」のように分かれたとき
    if (wake) return +(wake[1] + wake[2]);
    s = s.replace(/\s+/g, '');
    if (/^\d{1,2}$/.test(s)) return +s;
    if (s in ONAJI) return ONAJI[s];
    if (s in KETA) return KETA[s];
    if (s in KANJI) return KANJI[s];
    let m = s.match(/^([一二三四五六七八九1-9])?十([一二三四五六七八九1-9])?$/);
    const n = (c) => KANJI[c] ?? KETA[c] ?? +c;
    if (m) return (m[1] ? n(m[1]) : 1) * 10 + (m[2] ? n(m[2]) : 0);
    m = s.match(YOMI);
    if (m) return (m[1] ? n(m[1]) : 1) * 10 + (m[3] ? n(m[3]) : 0);
    return null;
  };
}
