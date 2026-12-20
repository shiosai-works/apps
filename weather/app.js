{
const J = "https://www.jma.go.jp/bosai/";
const KEY = "jw.station";
const LKEY = "jw.lang";
let LANG = (()=>{ try{ const v=localStorage.getItem(LKEY); if(v==="ja"||v==="en") return v; }catch(e){} return /^ja/i.test(navigator.language||"ja")?"ja":"en"; })();
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PREF_EN = {"11":"Hokkaido (Soya)","12":"Hokkaido (Kamikawa)","13":"Hokkaido (Rumoi)","14":"Hokkaido (Ishikari)","15":"Hokkaido (Sorachi)","16":"Hokkaido (Shiribeshi)","17":"Hokkaido (Abashiri)","18":"Hokkaido (Nemuro)","19":"Hokkaido (Kushiro)","20":"Hokkaido (Tokachi)","21":"Hokkaido (Iburi)","22":"Hokkaido (Hidaka)","23":"Hokkaido (Oshima)","24":"Hokkaido (Hiyama)",
  "31":"Aomori","32":"Akita","33":"Iwate","34":"Miyagi","35":"Yamagata","36":"Fukushima","40":"Ibaraki","41":"Tochigi","42":"Gunma","43":"Saitama","44":"Tokyo","45":"Chiba","46":"Kanagawa","48":"Nagano","49":"Yamanashi","50":"Shizuoka","51":"Aichi","52":"Gifu","53":"Mie","54":"Niigata","55":"Toyama","56":"Ishikawa","57":"Fukui",
  "60":"Shiga","61":"Kyoto","62":"Osaka","63":"Hyogo","64":"Nara","65":"Wakayama","66":"Okayama","67":"Hiroshima","68":"Shimane","69":"Tottori","71":"Tokushima","72":"Kagawa","73":"Ehime","74":"Kochi","81":"Yamaguchi","82":"Fukuoka","83":"Oita","84":"Nagasaki","85":"Saga","86":"Kumamoto","87":"Miyazaki","88":"Kagoshima","91":"Okinawa (Main Island)","92":"Okinawa (Daito)","93":"Okinawa (Miyako)","94":"Okinawa (Yaeyama)"};
const SRC = '<a href="https://www.jma.go.jp/bosai/amedas/" target="_blank" rel="noopener">AMeDAS</a>';
const L10N = {
ja:{ app:"天気概況", titleOf:s=>`${s}の天気概況`, desc:"気象庁のアメダスと天気予報から、選んだ地点の過去24時間の観測と、これからの見通しを読みやすくまとめる個人用の天気アプリ。",
  langBtn:"EN", change:"地点を変更", refreshTitle:"最新のデータに更新", refreshAria:"最終更新（押すと最新のデータに更新）", close:"閉じる",
  lead:"見たい地点を選んでください。気象庁のアメダスの観測値と、その地域の天気予報を表示します。", geo:"現在地から近い地点を探す", or:"または",
  ph:"地点名で探す（例：東京、なは）", qAria:"地点名で探す", prefAria:"地域から選ぶ", prefOpt:"地域から選ぶ",
  listLoading:"地点一覧を読み込んでいます…", listNone:"見つかりませんでした。", listErr:"地点一覧を読み込めませんでした。通信状態を確認してください。",
  noGeo:"この端末では位置情報が使えません。", locating:"現在地を確認しています…", geoDenied:"位置情報の利用が許可されていません。設定で許可するか、地点名で探してください。", geoFail:"現在地を取得できませんでした。地点名で探してください。",
  offline:"オフラインのため、前回取得したデータを表示しています。", loadErr:"気象庁のデータを読み込めませんでした。しばらくしてから更新してください。", offlineNone:"オフラインで、保存されたデータもありません。", noData:"この地点の観測データがありません。",
  temp:"気温", vs24:v=>`24時間前より ${v}℃`, rain24:"24時間の降水量", last1h:v=>`直近1時間 ${v}mm`, noRain:"降水なし", hum:"湿度", ago24:v=>`24時間前 ${v}%`, wind:"風", windNote:(d,m)=>`${d}の風・最大 ${m}m/s`,
  sun24:"日照（24時間）", hourUnit:"時間", minTxt:v=>`${v}分`,
  dirs:["静穏","北北東","北東","東北東","東","東南東","南東","南南東","南","南南西","南西","西南西","西","西北西","北西","北北西","北"],
  outlook:"これからの見通し", pop:"降水確率", week:"週間予報", ovT:"天気概況", chTemp:"気温", chTempNote:"薄く塗った範囲は雨が観測された時間帯。", chRain:"降水量", chRainSub:"10分ごとの雨量（mm）",
  other:"そのほかの観測", mHum:"湿度", mPres:"海面気圧", mWind:"風速", mWindNote:"上の矢印は風が吹いていく向き。", mSun:"日照時間", allData:"10分ごとの観測値をすべて見る",
  footer:`出典：気象庁（${'<a href="https://www.jma.go.jp/bosai/amedas/" target="_blank" rel="noopener">アメダス</a>'}・<a href="https://www.jma.go.jp/bosai/forecast/" target="_blank" rel="noopener">天気予報</a>）のデータを加工して表示しています。`,
  sumSun:v=>`計 ${v} 時間`, hr:h=>`${h}時`, max:"最高", min:"最低",
  tTemp:"気温", tRain10:"降水（10分）", tCum:"降水（積算）", tHum:"湿度", tPres:"海面気圧", tWind:"風", tSun:"日照", tSunU:"分",
  th:["日時","気温 ℃","湿度 %","気圧 hPa","風向","風速 m/s","降水 mm","積算 mm","日照 分"],
  md:(m,d)=>`${m}月${d}日`, today:"今日", tomorrow:"明日", dayAfter:"明後日", dayFmt:(d,w)=>`${d}日(${w})`, wk:["日","月","火","水","木","金","土"],
  popArea:"6時間ごと", popSpan:h=>`${h}–${h+6}時`, noFc:"表示できる予報がありません。" },
en:{ app:"Weather", titleOf:s=>`${s} weather`, desc:"Past 24 hours of observations and the outlook for a station, from the Japan Meteorological Agency.",
  langBtn:"日本語", change:"Location", refreshTitle:"Refresh", refreshAria:"Last updated (tap to refresh)", close:"Close",
  lead:"Pick a station for observations and forecast.", geo:"Find nearest station", or:"or",
  ph:"Search station (e.g. Tokyo, Naha)", qAria:"Search station", prefAria:"Choose region", prefOpt:"Region",
  listLoading:"Loading stations…", listNone:"No match.", listErr:"Couldn't load stations. Check your connection.",
  noGeo:"Location is unavailable.", locating:"Locating…", geoDenied:"Location permission denied.", geoFail:"Couldn't get your location.",
  offline:"Offline: showing the last data.", loadErr:"Couldn't load JMA data. Try again later.", offlineNone:"Offline, and no saved data.", noData:"No data for this station.",
  temp:"Temp", vs24:v=>`${v}℃ vs 24h ago`, rain24:"Rain, 24h", last1h:v=>`${v}mm last hour`, noRain:"None", hum:"Humidity", ago24:v=>`${v}% 24h ago`, wind:"Wind", windNote:(d,m)=>`${d} · max ${m}m/s`,
  sun24:"Sun, 24h", hourUnit:"h", minTxt:v=>`${v} min`,
  dirs:["Calm","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW","N"],
  outlook:"Forecast", pop:"Rain chance", week:"This week", ovT:"", chTemp:"Temperature", chTempNote:"Shaded: rain observed.", chRain:"Rain", chRainSub:"mm per 10 min",
  other:"More", mHum:"Humidity", mPres:"Pressure", mWind:"Wind", mWindNote:"Arrows: direction the wind blows toward.", mSun:"Sunshine", allData:"All 10-min data",
  footer:`Source: Japan Meteorological Agency (${SRC}, <a href="https://www.jma.go.jp/bosai/forecast/" target="_blank" rel="noopener">forecast</a>), processed.`,
  sumSun:v=>`${v} h`, hr:h=>`${h}:00`, max:"High", min:"Low",
  tTemp:"Temp", tRain10:"Rain (10 min)", tCum:"Rain (total)", tHum:"Humidity", tPres:"Pressure", tWind:"Wind", tSun:"Sunshine", tSunU:"min",
  th:["Time (JST)","Temp ℃","Hum %","hPa","Dir","m/s","Rain mm","Total mm","Sun min"],
  md:(m,d)=>`${MON[m-1]} ${d}`, today:"Today", tomorrow:"Tomorrow", dayAfter:"", dayFmt:(d,w)=>`${w} ${d}`, wk:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],
  popArea:"per 6 h", popSpan:h=>`${h}–${h+6}h`, noFc:"No forecast available." }
};
const tr = (k,...a) => { const v=L10N[LANG][k]; return typeof v==="function"?v(...a):v; };
const DIR = i => L10N[LANG].dirs[i];
const WX3 = {1:"Rain, some sun",2:"Rain, with breaks",3:"Rain, some snow",4:"Rain or snow",6:"Heavy rain",8:"Rain, strong wind",9:"Rain, some snow",11:"Rain, then sunny",13:"Rain, then cloudy",14:"Rain, then snow",15:"Rain, then snow",16:"Rain or snow, then sunny",17:"Rain or snow, then cloudy",20:"Rain, then sunny",21:"Rain, then cloudy",22:"Rain, some snow",23:"Rain, then sunny",24:"Rain, then sunny",25:"Rain, then sunny",26:"Rain, then snow",27:"Rain, then snow",28:"Rain, heavy at times",29:"Rain, some sleet",40:"Rain or snow",50:"Rain, thunderstorms",61:"Rain or snow, then sunny",71:"Rain or snow, then cloudy"};
const WX4 = {1:"Snow, some sun",2:"Snow, with breaks",3:"Snow, some rain",5:"Heavy snow",6:"Snow, strong wind",7:"Snowstorm",9:"Snow, some rain",11:"Snow, then sunny",13:"Snow, then cloudy",14:"Snow, then rain",20:"Snow, then sunny",21:"Snow, then cloudy",22:"Snow, then rain",23:"Snow, then rain",24:"Snow, then rain",25:"Snow, heavy at times",26:"Snow, some sleet",27:"Snow, some sleet",50:"Snow, thunderstorms"};
// short English label from a JMA weather code (the forecast text itself is Japanese only)
function wxEn(code){
  const c=Number(code), d1=Math.floor(c/100), n=c%100; if(!c||d1<1||d1>4) return "";
  if(d1===3) return WX3[n]||"Rain"; if(d1===4) return WX4[n]||"Snow";
  const b=d1===1?"Sunny":"Cloudy", o=d1===1?"partly cloudy":"partly sunny", x=d1===1?"cloudy":"sunny";
  if(n===0) return b; if(n===1) return d1===1?"Partly cloudy":"Cloudy, some sun";
  if(n<=3) return b+", some rain"; if(n<=5) return b+", some snow"; if(n<=7) return b+", some rain or snow"; if(n===8) return b+", some thunderstorms"; if(n===9) return "Fog";
  if(n===10) return `${b}, then ${o}`; if(n===11) return `${b}, then ${x}`; if(n<=14) return b+", then rain"; if(n<=17) return b+", then snow"; if(n===18) return b+", then rain or snow"; if(n===19) return b+", then thunderstorms";
  if(n===23) return d1===1?"Sunny, some thunderstorms":"Cloudy, some sun"; if(n===30) return d1===1?"Fog, then sunny":b+", some snow"; if(n===31) return b+", some fog"; if(n===32) return "Sunny, some clouds";
  if(n<=26) return b+", some rain"; if(n<=30) return b+", some snow"; if(n===40) return b+", some thunderstorms"; if(n===50) return b+", some snow, thunderstorms"; if(n===60||n===70) return b+", some rain or snow"; if(n===81) return b+", then rain or snow";
  return b;
}
const PREF = {"11":"北海道（宗谷）","12":"北海道（上川）","13":"北海道（留萌）","14":"北海道（石狩）","15":"北海道（空知）","16":"北海道（後志）","17":"北海道（網走・北見・紋別）","18":"北海道（根室）","19":"北海道（釧路）","20":"北海道（十勝）","21":"北海道（胆振）","22":"北海道（日高）","23":"北海道（渡島）","24":"北海道（檜山）",
  "31":"青森県","32":"秋田県","33":"岩手県","34":"宮城県","35":"山形県","36":"福島県","40":"茨城県","41":"栃木県","42":"群馬県","43":"埼玉県","44":"東京都","45":"千葉県","46":"神奈川県","48":"長野県","49":"山梨県","50":"静岡県","51":"愛知県","52":"岐阜県","53":"三重県","54":"新潟県","55":"富山県","56":"石川県","57":"福井県",
  "60":"滋賀県","61":"京都府","62":"大阪府","63":"兵庫県","64":"奈良県","65":"和歌山県","66":"岡山県","67":"広島県","68":"島根県","69":"鳥取県","71":"徳島県","72":"香川県","73":"愛媛県","74":"高知県","81":"山口県","82":"福岡県","83":"大分県","84":"長崎県","85":"佐賀県","86":"熊本県","87":"宮崎県","88":"鹿児島県","91":"沖縄県（本島）","92":"沖縄県（大東島）","93":"沖縄県（宮古島）","94":"沖縄県（八重山）"};
const ICON = {
  sun:`<circle cx="20" cy="20" r="7.5" fill="#d97757"/><g stroke="#d97757" stroke-width="2.6" stroke-linecap="round"><path d="M20 3.5v4M20 32.5v4M3.5 20h4M32.5 20h4M8.3 8.3l2.8 2.8M28.9 28.9l2.8 2.8M8.3 31.7l2.8-2.8M28.9 11.1l2.8-2.8"/></g>`,
  cloud:`<circle cx="26" cy="13" r="6" fill="#d97757"/><path d="M11 31h17.5a6.5 6.5 0 0 0 .4-13 9 9 0 0 0-17.2 2.6A5.2 5.2 0 0 0 11 31z" fill="#e8e6dc" stroke="#141413" stroke-width="1.6" stroke-linejoin="round"/>`,
  rain:`<path d="M11 24h17.5a6.5 6.5 0 0 0 .4-13 9 9 0 0 0-17.2 2.6A5.2 5.2 0 0 0 11 24z" fill="#d97757"/><g stroke="#6a9bcc" stroke-width="2.4" stroke-linecap="round"><path d="M13 29l-1.6 4M20 29l-1.6 4M27 29l-1.6 4"/></g>`,
  snow:`<path d="M11 24h17.5a6.5 6.5 0 0 0 .4-13 9 9 0 0 0-17.2 2.6A5.2 5.2 0 0 0 11 24z" fill="#d97757"/><g fill="#6a9bcc"><circle cx="13" cy="31" r="1.8"/><circle cx="20" cy="33" r="1.8"/><circle cx="27" cy="31" r="1.8"/></g>`
};

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2,"0");
const jst = d => new Date(d.getTime()+9*3600e3);
const hm = d => { const j=jst(d); return `${j.getUTCHours()}:${pad(j.getUTCMinutes())}`; };
const md = d => { const j=jst(d); return tr("md",j.getUTCMonth()+1,j.getUTCDate()); };
const mdhm = d => `${md(d)} ${hm(d)}`;
const todayStr = () => { const n=jst(new Date()); return `${n.getUTCFullYear()}-${pad(n.getUTCMonth()+1)}-${pad(n.getUTCDate())}`; };
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (v,dg=1) => v==null||isNaN(v) ? "—" : v.toFixed(dg);
const deg = a => a[0]+a[1]/60;
const dist = (la1,lo1,la2,lo2) => { const r=Math.PI/180, x=Math.sin((la2-la1)*r/2)**2+Math.cos(la1*r)*Math.cos(la2*r)*Math.sin((lo2-lo1)*r/2)**2; return 12742*Math.asin(Math.sqrt(x)); };
const kata = s => s.replace(/[\u3041-\u3096]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
const getJSON = async u => { const r=await fetch(J+u,{cache:"no-cache"}); if(!r.ok) throw new Error(r.status); return r.json(); };
const store = { get(){ try{ return JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){ return null; } }, set(v){ try{ localStorage.setItem(KEY,JSON.stringify(v)); }catch(e){} } };

let TABLE=null, FAREA=null, ST=null, D=[], FC=null, busy=false, SK=null, GK=null;
const stName = s => LANG==="en" ? (s.en||s.name) : s.name;
function setStatus(k,...a){ SK=k?[k,a]:null; $("status").textContent=k?tr(k,...a):""; }
function setGeo(k,...a){ GK=k?[k,a]:null; $("geostatus").textContent=k?tr(k,...a):""; }
function renderTitle(){ const n=ST?tr("titleOf",stName(ST)):tr("app"); $("title").textContent=ST?n:tr("app"); document.title=n; }

// ---------- constants ----------
async function loadConsts(){
  if(TABLE) return;
  const [t,fa]=await Promise.all([getJSON("amedas/const/amedastable.json"),getJSON("forecast/const/forecast_area.json")]);
  TABLE=Object.entries(t).filter(([k,v])=>v.elems&&v.elems[0]==="1").map(([k,v])=>({code:k,name:v.kjName,kana:v.knName||"",en:v.enName||"",lat:deg(v.lat),lon:deg(v.lon),pref:k.slice(0,2)}));
  const byCode=Object.fromEntries(Object.entries(t).map(([k,v])=>[k,v]));
  FAREA=[];
  for(const [office,list] of Object.entries(fa)) for(const a of list) for(const c of a.amedas||[]){ const v=byCode[c]; if(v) FAREA.push({office,class10:a.class10,rep:c,lat:deg(v.lat),lon:deg(v.lon)}); }
}
function forecastFor(st){
  let best=null,bd=1e9; for(const f of FAREA){ const d=dist(st.lat,st.lon,f.lat,f.lon); if(d<bd){bd=d;best=f;} } return best;
}

// ---------- picker ----------
function openPicker(first){
  $("pick").hidden=false; $("app").hidden=true; $("closepick").hidden=!!first;
  window.scrollTo(0,0);
  renderList();
}
function closePicker(){ $("pick").hidden=true; $("app").hidden=false; drawAll(); }
function renderList(){
  if(!TABLE){ $("list").innerHTML=`<li class="note">${esc(tr("listLoading"))}</li>`; return; }
  const q=kata($("q").value.trim()), p=$("pref").value;
  let a=TABLE;
  if(q) a=a.filter(s=>s.name.includes(q)||s.kana.includes(q)||s.en.toLowerCase().includes(q.toLowerCase()));
  else if(p) a=a.filter(s=>s.pref===p);
  else { $("list").innerHTML=""; return; }
  const en=LANG==="en";
  $("list").innerHTML=a.slice(0,80).map(s=>`<li><button type="button" data-c="${esc(s.code)}"><b>${esc(stName(s))}</b><span>${esc(en?(PREF_EN[s.pref]||""):`${s.kana} · ${PREF[s.pref]||""}`)}</span></button></li>`).join("")||`<li class="note">${esc(tr("listNone"))}</li>`;
}
function choose(code){
  const s=TABLE.find(x=>x.code===code); if(!s) return;
  ST={code:s.code,name:s.name,en:s.en,lat:s.lat,lon:s.lon}; store.set(ST);
  closePicker(); load();
}
function locate(){
  if(!navigator.geolocation){ setGeo("noGeo"); return; }
  setGeo("locating");
  navigator.geolocation.getCurrentPosition(async pos=>{
    try{ await loadConsts(); }catch(e){ setGeo("listErr"); return; }
    const {latitude:la,longitude:lo}=pos.coords;
    let b=null,bd=1e9; for(const s of TABLE){ const d=dist(la,lo,s.lat,s.lon); if(d<bd){bd=d;b=s;} }
    setGeo(null); choose(b.code);
  }, err=>{ setGeo(err.code===1?"geoDenied":"geoFail"); }, {enableHighAccuracy:false,timeout:15000,maximumAge:600000});
}

// ---------- observations ----------
async function loadObs(code){
  const lt=new Date((await fetch(J+"amedas/data/latest_time.txt",{cache:"no-cache"}).then(r=>r.text())).trim());
  const start=new Date(lt.getTime()-24*3600e3), keys=new Set();
  for(let t=start.getTime()-3*3600e3;t<=lt.getTime();t+=3600e3){ const j=jst(new Date(t)); keys.add(`${j.getUTCFullYear()}${pad(j.getUTCMonth()+1)}${pad(j.getUTCDate())}_${pad(Math.floor(j.getUTCHours()/3)*3)}`); }
  const all={};
  await Promise.all([...keys].map(async k=>{ try{ Object.assign(all,await getJSON(`amedas/data/point/${code}/${k}.json`)); }catch(e){} }));
  const v=(o,k)=>o&&o[k]&&o[k][0]!=null?o[k][0]:null;
  const rows=[];
  for(let t=start.getTime();t<=lt.getTime();t+=600e3){ const j=jst(new Date(t)); const o=all[`${j.getUTCFullYear()}${pad(j.getUTCMonth()+1)}${pad(j.getUTCDate())}${pad(j.getUTCHours())}${pad(j.getUTCMinutes())}00`];
    rows.push({t:new Date(t),temp:v(o,"temp"),hum:v(o,"humidity"),pres:v(o,"normalPressure"),wind:v(o,"wind"),dir:v(o,"windDirection"),rain:v(o,"precipitation10m"),sun:v(o,"sun10m")}); }
  while(rows.length>1 && rows[rows.length-1].temp==null && rows[rows.length-1].rain==null) rows.pop();
  return rows;
}

// ---------- forecast ----------
async function loadFc(st){
  const fa=forecastFor(st); if(!fa) return null;
  const [f,o]=await Promise.all([getJSON(`forecast/data/forecast/${fa.office}.json`),getJSON(`forecast/data/overview_forecast/${fa.office}.json`).catch(()=>null)]);
  const t0=f[0].timeSeries, A=(t,c)=>t.areas.find(a=>a.area.code===c);
  const e=A(t0[0],fa.class10)||t0[0].areas[0], pa=A(t0[1],e.area.code)||t0[1].areas[0];
  const ta=t0[2]?(A(t0[2],fa.rep)||t0[2].areas[0]):null;
  const fc={office:f[0].publishingOffice,area:e.area.name,reportDatetime:f[0].reportDatetime,overviewAt:o?.reportDatetime,overview:o?.text||"",
    days:t0[0].timeDefines.map((d,i)=>({date:d,code:e.weatherCodes?.[i],weather:e.weathers?.[i]||"",wind:e.winds?.[i]||""})),
    pops:t0[1].timeDefines.map((d,i)=>({time:d,pop:pa.pops?.[i]??""})),
    temps:ta?t0[2].timeDefines.map((d,i)=>({time:d,temp:ta.temps?.[i]??""})):[], tempName:ta?.area.name||"", week:[], weekArea:""};
  if(f[1]){ const w0=f[1].timeSeries[0], w1=f[1].timeSeries[1];
    let i=w0.areas.findIndex(a=>a.area.code===fa.class10);
    if(i<0&&w1) i=w1.areas.findIndex(a=>a.area.code===fa.rep);
    if(i<0) i=0;
    const w=w0.areas[i], y=w1?.areas[i]||w1?.areas[0];
    fc.weekArea=w.area.name; fc.weekTemp=y?.area.name||"";
    fc.week=w0.timeDefines.map((d,k)=>({date:d,code:w.weatherCodes?.[k],pop:w.pops?.[k]??"",min:y?.tempsMin?.[k]??"",max:y?.tempsMax?.[k]??""}));
  }
  return fc;
}

// ---------- main load ----------
async function load(){
  if(!ST||busy) return; busy=true;
  const btn=$("refresh"); btn.disabled=true;
  renderTitle(); setStatus(null);
  try{
    await loadConsts();
    if(!ST.en){ const s=TABLE.find(x=>x.code===ST.code); if(s){ ST.en=s.en; store.set(ST); renderTitle(); } }
    const [rows,fc]=await Promise.all([loadObs(ST.code),loadFc(ST).catch(()=>null)]);
    D=rows; FC=fc; renderAll();
    if(!navigator.onLine) setStatus("offline");
  }catch(e){
    setStatus(navigator.onLine?"loadErr":"offlineNone");
  }finally{ busy=false; btn.disabled=false; }
}

// ---------- text ----------
function addCum(){ let c=0; D.forEach(d=>{ c+=d.rain||0; d.cum=Math.round(c*10)/10; }); }
function extreme(k,fn){ let b=null; D.forEach(d=>{ if(d[k]!=null&&(b==null||fn(d[k],b[k]))) b=d; }); return b; }
function last(k){ for(let i=D.length-1;i>=0;i--) if(D[i][k]!=null) return D[i]; return D[D.length-1]; }
const has = k => D.some(d=>d[k]!=null);
const mode = a => { const c={}; a.forEach(x=>{ if(x!=null&&x!==0) c[x]=(c[x]||0)+1; }); return Number(Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]); };
function renderText(){
  const L=D[D.length-1], F=D[0];
  const wMax=extreme("wind",(a,b)=>a>b);
  const dT=last("temp").temp-F.temp, total=L.cum, r1h=D.slice(-6).reduce((s,d)=>s+(d.rain||0),0);
  const firstRain=D.find(d=>d.rain>0), sunTot=D.reduce((s,d)=>s+(d.sun||0),0);
  const sunny=D.slice(-6).some(d=>d.sun>0);
  $("wx").innerHTML = r1h>0 ? (last("temp").temp<=1?ICON.snow:ICON.rain) : sunny ? ICON.sun : ICON.cloud;
  const sg=dT>0?"+":dT<0?"−":"±";
  const figs=[[tr("temp"),fmt(last("temp").temp),"℃",tr("vs24",`${sg}${Math.abs(dT).toFixed(1)}`)],
    [tr("rain24"),fmt(total),"mm",firstRain?tr("last1h",r1h.toFixed(1)):tr("noRain")]];
  if(has("hum")) figs.push([tr("hum"),last("hum").hum??"—","%",tr("ago24",F.hum??"—")]);
  if(has("wind")) figs.push([tr("wind"),fmt(last("wind").wind),"m/s",tr("windNote",DIR(last("wind").dir)??"—",fmt(wMax?.wind))]);
  if(!has("hum")&&has("sun")) figs.push([tr("sun24"),(sunTot/60).toFixed(1),tr("hourUnit"),tr("minTxt",sunTot)]);
  $("figs").innerHTML=figs.map(([l,v,u,n])=>`<div class="fig"><dt>${l}</dt><dd><div class="v">${esc(v)}<small>${u}</small></div><div class="n">${esc(n)}</div></dd></div>`).join("");
  $("range").textContent=`${mdhm(F.t)} – ${mdhm(L.t)}`;
  { const j=jst(L.t); $("when").textContent= j.getUTCDate()===jst(new Date()).getUTCDate() ? hm(L.t) : `${j.getUTCMonth()+1}/${j.getUTCDate()} ${hm(L.t)}`; }
  $("v-hum").textContent=`${last("hum").hum??"—"}%`;
  $("v-pres").textContent=`${fmt(last("pres").pres)} hPa`;
  $("v-wind").textContent=`${DIR(last("wind").dir)??"—"} ${fmt(last("wind").wind)} m/s`;
  $("v-sun").textContent=tr("sumSun",(sunTot/60).toFixed(1));
  for(const k of ["hum","pres","wind","sun"]) $("m-"+k).hidden=!has(k);
  $("multi").hidden=!["hum","pres","wind","sun"].some(has);
}

// ---------- charts ----------
const charts=[];
function niceTicks(lo,hi,n=4){ const span=hi-lo||1, s0=span/n, mag=10**Math.floor(Math.log10(s0)); const step=[1,2,2.5,5,10].map(s=>s*mag).find(s=>s>=s0);
  const t=[]; for(let v=Math.floor(lo/step)*step; v<=Math.ceil(hi/step)*step+1e-9; v+=step) t.push(Math.round(v*1000)/1000); return t; }
function chart(id,key,color,o={}){ charts.push(Object.assign({svg:$(id),key,color,type:"line",h:150,yMin:null,yMax:null,dg:1,unit:"",labels:false,arrows:false,shade:true},o)); }
function drawAll(){ if(D.length>1) charts.forEach(c=>{ if(c.svg.closest("[hidden]")) return; draw(c); }); }
function draw(c){
  const svg=c.svg, W=svg.clientWidth||600, H=c.h, M={l:4,r:40,t:c.arrows?22:14,b:26};
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.setAttribute("height",H);
  const vals=D.map(d=>d[c.key]).filter(v=>v!=null); if(!vals.length){ svg.innerHTML=""; return; }
  let lo=c.yMin??Math.min(...vals), hi=c.yMax??Math.max(...vals);
  if(c.type==="bar"&&c.yMax==null) hi=Math.max(hi,0.5);
  if(c.type==="line"&&c.yMin==null){ const p=(hi-lo)*.1||1; lo-=p; hi+=p; }
  const tk=niceTicks(lo,hi); lo=Math.min(lo,tk[0]); hi=Math.max(hi,tk[tk.length-1]);
  const t0=D[0].t.getTime(), t1=D[D.length-1].t.getTime();
  const x=t=>M.l+(t-t0)/(t1-t0)*(W-M.l-M.r), y=v=>M.t+(1-(v-lo)/(hi-lo))*(H-M.t-M.b);
  let s="";
  if(c.shade){ const rs=D.filter(d=>d.rain>0); if(rs.length){ const a=x(Math.max(t0,rs[0].t.getTime()-600e3)), b=x(rs[rs.length-1].t.getTime()); s+=`<rect x="${a}" y="${M.t}" width="${Math.max(2,b-a)}" height="${H-M.t-M.b}" fill="var(--wash)"/>`; } }
  tk.forEach(v=>{ s+=`<line class="gl" x1="${M.l}" x2="${W-M.r}" y1="${y(v)}" y2="${y(v)}"/><text x="${W-M.r+6}" y="${y(v)+4}">${v}</text>`; });
  const step=W<520?6:3;
  for(let t=Math.ceil(t0/3600e3)*3600e3; t<=t1; t+=3600e3){ const j=jst(new Date(t)), h=j.getUTCHours(); if(h%step) continue;
    s+=`<text x="${x(t)}" y="${H-6}" text-anchor="middle"${h===0?' class="lbl"':''}>${h===0?`${j.getUTCMonth()+1}/${j.getUTCDate()}`:tr("hr",h)}</text>`;
    if(h===0) s+=`<line x1="${x(t)}" x2="${x(t)}" y1="${M.t}" y2="${H-M.b}" stroke="var(--sub)" stroke-width="1" stroke-dasharray="2 3"/>`; }
  s+=`<line x1="${M.l}" x2="${W-M.r}" y1="${H-M.b}" y2="${H-M.b}" stroke="var(--ink)" stroke-width="1"/>`;
  if(c.type==="bar"){ const bw=Math.max(1.2,(W-M.l-M.r)/D.length-1.5);
    D.forEach(d=>{ const v=d[c.key]; if(!v) return; s+=`<rect x="${x(d.t.getTime())-bw/2}" y="${y(v)}" width="${bw}" height="${y(lo)-y(v)}" fill="${c.color}"/>`; });
  } else { let p="",on=false; D.forEach(d=>{ const v=d[c.key]; if(v==null){on=false;return;} p+=(on?"L":"M")+x(d.t.getTime()).toFixed(1)+","+y(v).toFixed(1); on=true; });
    s+=`<path d="${p}" fill="none" stroke="${c.color}" stroke-width="${c.labels?2.4:1.6}" stroke-linejoin="round" stroke-linecap="round"/>`; }
  if(c.labels){ const mx=extreme(c.key,(a,b)=>a>b), mn=extreme(c.key,(a,b)=>a<b), L=last(c.key);
    [[mx,tr("max"),-10],[mn,tr("min"),20]].forEach(([d,lb,dy])=>{ const X=x(d.t.getTime()), Y=y(d[c.key]); const an=X>W-M.r-60?"end":X<M.l+50?"start":"middle";
      s+=`<circle cx="${X}" cy="${Y}" r="3.5" fill="${c.color}"/><text class="lbl" x="${X}" y="${Y+dy}" text-anchor="${an}">${lb} ${d[c.key].toFixed(c.dg)}${c.unit}</text>`; });
    s+=`<circle cx="${x(L.t.getTime())}" cy="${y(L[c.key])}" r="4" fill="var(--bg)" stroke="${c.color}" stroke-width="2"/>`; }
  if(c.arrows){ D.forEach((d,i)=>{ if(i%(W<520?12:6)||d.dir==null||d.dir===0) return; const X=x(d.t.getTime()), a=d.dir*22.5;
    s+=`<g transform="translate(${X},${M.t-12}) rotate(${a})"><path d="M0,-5 L0,5 M-3,1.5 L0,5 L3,1.5" stroke="var(--sub)" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`; }); }
  s+=`<line class="cross" id="${svg.id}-x" y1="${M.t}" y2="${H-M.b}" x1="0" x2="0" visibility="hidden"/><circle id="${svg.id}-p" r="4" visibility="hidden" fill="${c.color}" stroke="var(--bg)" stroke-width="2" cx="-20" cy="-20"/><rect x="${M.l}" y="0" width="${W-M.l-M.r}" height="${H}" fill="transparent"/>`;
  svg.innerHTML=s; c.x=x; c.y=y; c.W=W; c.M=M;
  svg.onpointermove=e=>hover(e,c); svg.onpointerdown=e=>hover(e,c); svg.onpointerleave=unhover; svg.onpointercancel=unhover;
  svg.onpointerup=e=>{ if(e.pointerType!=="mouse") unhover(); };
}
const tip=$("tip");
function hover(e,c){
  const r=c.svg.getBoundingClientRect(), px=(e.clientX-r.left)*(c.W/r.width);
  let i=Math.round((px-c.M.l)/(c.W-c.M.l-c.M.r)*(D.length-1)); i=Math.max(0,Math.min(D.length-1,i)); const d=D[i];
  charts.forEach(k=>{ if(!k.x) return; const X=k.x(d.t.getTime()), ln=$(k.svg.id+"-x"), pt=$(k.svg.id+"-p"); if(!ln) return;
    ln.setAttribute("x1",X); ln.setAttribute("x2",X); ln.setAttribute("visibility","visible");
    const v=d[k.key]; if(v!=null&&k.type==="line"){ pt.setAttribute("cx",X); pt.setAttribute("cy",k.y(v)); pt.setAttribute("visibility","visible"); } else pt.setAttribute("visibility","hidden"); });
  const row=(l,v,k)=>k&&!has(k)?"":`<div class="r"><span>${l}</span><b>${esc(v)}</b></div>`;
  tip.innerHTML=`<div class="t">${mdhm(d.t)}</div>`+row(tr("tTemp"),fmt(d.temp)+"℃")+row(tr("tRain10"),fmt(d.rain)+"mm")+row(tr("tCum"),fmt(d.cum)+"mm")+
    row(tr("tHum"),(d.hum??"—")+"%","hum")+row(tr("tPres"),fmt(d.pres)+"hPa","pres")+row(tr("tWind"),`${DIR(d.dir)??"—"} ${fmt(d.wind)}m/s`,"wind")+row(tr("tSun"),(d.sun??"—")+tr("tSunU"),"sun");
  tip.style.display="block";
  const tw=tip.offsetWidth, th=tip.offsetHeight; let lx=e.clientX+16; if(lx+tw>innerWidth-8) lx=e.clientX-tw-16; let ly=e.clientY-th-14; if(ly<8) ly=e.clientY+18;
  tip.style.left=lx+"px"; tip.style.top=ly+"px";
}
function unhover(){ tip.style.display="none"; charts.forEach(k=>{ $(k.svg.id+"-x")?.setAttribute("visibility","hidden"); $(k.svg.id+"-p")?.setAttribute("visibility","hidden"); }); }

function renderTable(){
  const rows=[...D].reverse().map(d=>`<tr><td>${mdhm(d.t)}</td><td>${fmt(d.temp)}</td><td>${d.hum??"—"}</td><td>${fmt(d.pres)}</td><td>${DIR(d.dir)??"—"}</td><td>${fmt(d.wind)}</td><td>${fmt(d.rain)}</td><td>${fmt(d.cum)}</td><td>${d.sun??"—"}</td></tr>`).join("");
  $("tbl").innerHTML=`<thead><tr>${tr("th").map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody>`;
}

// ---------- forecast render ----------
const zen=x=>String(x??"").replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0));
const clean=x=>zen(x).replace(/　海上　では　/g,"、海上では").replace(/　/g,"");
const icon=c=>{ const k=String(c||"")[0]; return `<svg viewBox="0 0 40 40" aria-hidden="true">${k==="1"?ICON.sun:k==="2"?ICON.cloud:k==="4"?ICON.snow:k==="3"?ICON.rain:""}</svg>`; };
const ymd=s=>String(s).slice(0,10);
const jstDate=d=>{ const j=jst(d); return `${j.getUTCFullYear()}-${pad(j.getUTCMonth()+1)}-${pad(j.getUTCDate())}`; };
function dayName(s){ const diff=Math.round((Date.parse(ymd(s))-Date.parse(todayStr()))/864e5); const d=new Date(ymd(s)+"T00:00:00Z");
  return {lab:diff===0?tr("today"):diff===1?tr("tomorrow"):diff===2?tr("dayAfter"):"", md:tr("dayFmt",d.getUTCDate(),tr("wk")[d.getUTCDay()]), dow:d.getUTCDay()}; }
function renderFc(){
  $("outlook").hidden=!FC; if(!FC) return;
  const today=todayStr(), temps=FC.temps||[], week=FC.week||[], en=LANG==="en";
  const obsToday=()=>{ const v=D.filter(d=>d.temp!=null&&jstDate(d.t)===today).map(d=>d.temp); return v.length?[String(Math.round(Math.min(...v))),String(Math.round(Math.max(...v)))]:null; };
  const mm=date=>{ const w=week.find(x=>ymd(x.date)===date&&x.max!==""); if(w) return [w.min,w.max]; if(date<today) return null; if(date===today) return obsToday();
    const a=temps.filter(t=>ymd(t.time)===date), mn=a.find(t=>String(t.time).slice(11,13)==="00"), mx=a.find(t=>String(t.time).slice(11,13)==="09"); return mn&&mx&&mn.temp!==""?[mn.temp,mx.temp]:null; };
  $("days").innerHTML=FC.days.map(d=>{ const dn=dayName(d.date), t=mm(ymd(d.date));
    return `<div class="day"><div class="d">${esc(dn.lab)} ${esc(dn.md)}</div>${icon(d.code)}<div class="w">${esc(en?wxEn(d.code):clean(d.weather))}</div>${t?`<div class="t"><span class="mx">${esc(t[1])}℃</span> / <span class="mn">${esc(t[0])}℃</span></div>`:""}${en?"":`<div class="s">${esc(clean(d.wind))}</div>`}</div>`; }).join("");
  $("poparea").textContent=en?tr("popArea"):`6時間ごと・${FC.weekArea&&!FC.area.includes(FC.weekArea)&&FC.weekArea.length<8?FC.weekArea:""}${FC.area}`;
  const pops=FC.pops.filter(p=>Date.parse(p.time)+6*3600e3>Date.now());
  $("pops").innerHTML=pops.length?pops.map(p=>{ const h=Number(String(p.time).slice(11,13)), dn=dayName(p.time), v=Number(p.pop)||0;
    return `<div class="pr"><span>${esc(dn.lab||dn.md)} ${tr("popSpan",h)}</span><i><b style="width:${Math.max(0,Math.min(100,v))}%"></b></i><em>${p.pop===""?"—":esc(p.pop)+"%"}</em></div>`; }).join(""):`<p class="note">${esc(tr("noFc"))}</p>`;
  $("weekarea").textContent=en?"":`${FC.weekArea}${FC.weekTemp?`・気温は${FC.weekTemp}`:""}`;
  $("week").innerHTML=week.map(w=>{ const dn=dayName(w.date), t=mm(ymd(w.date));
    return `<div class="wd"><div class="d${dn.dow===0?" sun":dn.dow===6?" sat":""}">${esc(dn.md)}</div>${icon(w.code)}<div class="t">${t?`<span class="mx">${esc(t[1])}</span> / <span class="mn">${esc(t[0])}</span>`:"—"}</div><div class="p">${w.pop===""?"—":esc(w.pop)+"%"}</div></div>`; }).join("");
  $("wkwrap").hidden=!week.length;
  const ov=zen(FC.overview).split(/\n+/).map(x=>x.trim().replace(/^　+/,"")).filter(Boolean);
  $("ov").innerHTML=ov.map(x=>`<p>${esc(x)}</p>`).join(""); $("ovwrap").hidden=en||!ov.length;
  const at=d=>{ const t=new Date(d); return isNaN(t)?"":`${md(t)} ${hm(t)}`; };
  $("fcnote").textContent=en?`Forecast issued ${at(FC.reportDatetime)} JST. Temps: high / low.`:`${FC.office} ${at(FC.reportDatetime)} 発表の予報${FC.overviewAt?`（天気概況は ${at(FC.overviewAt)} 発表）`:""}。気温は 最高 / 最低。`;
}

function renderAll(){
  if(D.length<2){ setStatus("noData"); return; }
  addCum(); renderText(); renderFc(); drawAll(); renderTable();
}

// ---------- boot ----------
chart("ch-temp","temp","var(--temp)",{h:280,unit:"℃",labels:true});
chart("ch-rain","rain","var(--rain)",{type:"bar",h:140,yMin:0,shade:false});
chart("ch-hum","hum","var(--line)",{h:130,dg:0});
chart("ch-pres","pres","var(--line)",{h:130});
chart("ch-wind","wind","var(--line)",{h:140,yMin:0,arrows:true});
chart("ch-sun","sun","var(--line)",{type:"bar",h:130,yMin:0,yMax:10,dg:0,shade:false});
const ro=new ResizeObserver(()=>{ clearTimeout(window._rz); window._rz=setTimeout(drawAll,80); }); ro.observe(document.body);
addEventListener("scroll",unhover,{passive:true});
document.addEventListener("pointerdown",e=>{ if(!e.target.closest("svg")) unhover(); });
$("refresh").onclick=load;
// pull down at the top of the page to refresh
{ const ptr=$("ptr"), ic=ptr.firstElementChild, TH=50; let x0=0,y0=null,dy=0,on=false;
  const pose=d=>{ ptr.style.opacity=Math.min(1,d/TH); ptr.style.transform=`translateY(${Math.min(d*.5,48)-44}px)`; ic.style.transform=`rotate(${d*3}deg)`; };
  const rest=()=>{ ptr.classList.add("anim"); ptr.style.opacity=0; ptr.style.transform="translateY(-44px)"; ic.style.transform=""; setTimeout(()=>ptr.classList.remove("anim"),250); };
  addEventListener("touchstart",e=>{ y0=null; if(e.touches.length!==1||busy||$("app").hidden||scrollY>0) return; x0=e.touches[0].clientX; y0=e.touches[0].clientY; dy=0; on=false; ptr.classList.remove("anim"); },{passive:true});
  addEventListener("touchmove",e=>{ if(y0==null) return; const t=e.touches[0], dx=t.clientX-x0; dy=t.clientY-y0;
    if(!on){ if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)||dy<-8){ y0=null; return; } if(dy>8&&scrollY<=0) on=true; else return; }
    pose(dy-8); },{passive:true});
  const end=()=>{ if(y0==null) return; const go=on&&dy>=TH; y0=null;
    if(!go){ if(on) rest(); on=false; return; }
    on=false; ptr.classList.add("anim","spin"); ptr.style.opacity=1; ptr.style.transform="translateY(10px)";
    Promise.all([load(),new Promise(r=>setTimeout(r,600))]).finally(()=>{ ptr.classList.remove("spin"); rest(); }); };
  addEventListener("touchend",end,{passive:true}); addEventListener("touchcancel",end,{passive:true}); }
$("change").onclick=()=>openPicker(false);
$("closepick").onclick=closePicker;
$("geo").onclick=locate;
$("q").oninput=renderList;
$("pref").onchange=()=>{ $("q").value=""; renderList(); };
$("list").onclick=e=>{ const b=e.target.closest("button[data-c]"); if(b) choose(b.dataset.c); };
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible"&&ST&&D.length&&Date.now()-D[D.length-1].t.getTime()>20*60e3) load(); });

function applyLang(){
  document.documentElement.lang=LANG;
  document.querySelectorAll("[data-i18n]").forEach(e=>{ e.textContent=tr(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(e=>{ e.innerHTML=tr(e.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-ph]").forEach(e=>{ e.placeholder=tr(e.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-aria]").forEach(e=>{ e.setAttribute("aria-label",tr(e.dataset.i18nAria)); });
  document.querySelectorAll("[data-i18n-title]").forEach(e=>{ e.title=tr(e.dataset.i18nTitle); });
  document.querySelector('meta[name="description"]').content=tr("desc");
  const v=$("pref").value, P=LANG==="en"?PREF_EN:PREF;
  $("pref").innerHTML=`<option value="">${esc(tr("prefOpt"))}</option>`+Object.entries(P).map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join(""); $("pref").value=v;
  renderTitle(); if(SK) setStatus(SK[0],...SK[1]); if(GK) setGeo(GK[0],...GK[1]);
  if(!$("pick").hidden) renderList();
  if(D.length>1) renderAll();
}
document.querySelectorAll(".langbtn").forEach(b=>{ b.onclick=()=>{ LANG=LANG==="ja"?"en":"ja"; try{ localStorage.setItem(LKEY,LANG); }catch(e){} applyLang(); }; });
ST=store.get(); applyLang();
if(ST&&ST.code){ $("app").hidden=false; load(); } else openPicker(true);
loadConsts().then(()=>{ if(!$("pick").hidden) renderList(); }).catch(()=>{ if(!$("pick").hidden) $("list").innerHTML=`<li class="note">${esc(tr("listErr"))}</li>`; });
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
}
