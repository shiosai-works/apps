{
const J = "https://www.jma.go.jp/bosai/";
const KEY = "jw.station";
const DIRS = ["静穏","北北東","北東","東北東","東","東南東","南東","南南東","南","南南西","南西","西南西","西","西北西","北西","北北西","北"];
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
const md = d => { const j=jst(d); return `${j.getUTCMonth()+1}月${j.getUTCDate()}日`; };
const mdhm = d => `${md(d)} ${hm(d)}`;
const todayStr = () => { const n=jst(new Date()); return `${n.getUTCFullYear()}-${pad(n.getUTCMonth()+1)}-${pad(n.getUTCDate())}`; };
const ago = d => { const j=jst(d), n=jst(new Date()); return j.getUTCDate()===n.getUTCDate() ? `${hm(d)}` : `前日${hm(d)}`; };
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (v,dg=1) => v==null||isNaN(v) ? "—" : v.toFixed(dg);
const deg = a => a[0]+a[1]/60;
const dist = (la1,lo1,la2,lo2) => { const r=Math.PI/180, x=Math.sin((la2-la1)*r/2)**2+Math.cos(la1*r)*Math.cos(la2*r)*Math.sin((lo2-lo1)*r/2)**2; return 12742*Math.asin(Math.sqrt(x)); };
const kata = s => s.replace(/[\u3041-\u3096]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
const getJSON = async u => { const r=await fetch(J+u,{cache:"no-cache"}); if(!r.ok) throw new Error(r.status); return r.json(); };
const store = { get(){ try{ return JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){ return null; } }, set(v){ try{ localStorage.setItem(KEY,JSON.stringify(v)); }catch(e){} } };

let TABLE=null, FAREA=null, ST=null, D=[], FC=null, busy=false;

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
  if(!TABLE){ $("list").innerHTML=`<li class="note">地点一覧を読み込んでいます…</li>`; return; }
  const q=kata($("q").value.trim()), p=$("pref").value;
  let a=TABLE;
  if(q) a=a.filter(s=>s.name.includes(q)||s.kana.includes(q)||s.en.toLowerCase().includes(q.toLowerCase()));
  else if(p) a=a.filter(s=>s.pref===p);
  else { $("list").innerHTML=""; return; }
  $("list").innerHTML=a.slice(0,80).map(s=>`<li><button type="button" data-c="${esc(s.code)}"><b>${esc(s.name)}</b><span>${esc(s.kana)} · ${esc(PREF[s.pref]||"")}</span></button></li>`).join("")||`<li class="note">見つかりませんでした。</li>`;
}
function choose(code){
  const s=TABLE.find(x=>x.code===code); if(!s) return;
  ST={code:s.code,name:s.name,lat:s.lat,lon:s.lon}; store.set(ST);
  closePicker(); load();
}
function locate(){
  const st=$("geostatus");
  if(!navigator.geolocation){ st.textContent="この端末では位置情報が使えません。"; return; }
  st.textContent="現在地を確認しています…";
  navigator.geolocation.getCurrentPosition(async pos=>{
    try{ await loadConsts(); }catch(e){ st.textContent="地点一覧を読み込めませんでした。通信状態を確認してください。"; return; }
    const {latitude:la,longitude:lo}=pos.coords;
    let b=null,bd=1e9; for(const s of TABLE){ const d=dist(la,lo,s.lat,s.lon); if(d<bd){bd=d;b=s;} }
    st.textContent=""; choose(b.code);
  }, err=>{ st.textContent= err.code===1 ? "位置情報の利用が許可されていません。設定で許可するか、地点名で探してください。" : "現在地を取得できませんでした。地点名で探してください。"; }, {enableHighAccuracy:false,timeout:15000,maximumAge:600000});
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
  $("title").textContent=`${ST.name}の天気概況`; document.title=`${ST.name}の天気概況`;
  $("status").textContent="";
  try{
    await loadConsts();
    const [rows,fc]=await Promise.all([loadObs(ST.code),loadFc(ST).catch(()=>null)]);
    D=rows; FC=fc; renderAll();
    if(!navigator.onLine) $("status").textContent="オフラインのため、前回取得したデータを表示しています。";
  }catch(e){
    $("status").textContent= navigator.onLine ? "気象庁のデータを読み込めませんでした。しばらくしてから更新してください。" : "オフラインで、保存されたデータもありません。";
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
  const figs=[["気温",fmt(last("temp").temp),"℃",`24時間前より ${dT>0?"+":dT<0?"−":"±"}${Math.abs(dT).toFixed(1)}℃`],
    ["24時間の降水量",fmt(total),"mm",firstRain?`直近1時間 ${r1h.toFixed(1)}mm`:"降水なし"]];
  if(has("hum")) figs.push(["湿度",last("hum").hum??"—","%",`24時間前 ${F.hum??"—"}%`]);
  if(has("wind")) figs.push(["風",fmt(last("wind").wind),"m/s",`${DIRS[last("wind").dir]??"—"}の風・最大 ${fmt(wMax?.wind)}m/s`]);
  if(!has("hum")&&has("sun")) figs.push(["日照（24時間）",(sunTot/60).toFixed(1),"時間",`${sunTot}分`]);
  $("figs").innerHTML=figs.map(([l,v,u,n])=>`<div class="fig"><dt>${l}</dt><dd><div class="v">${esc(v)}<small>${u}</small></div><div class="n">${esc(n)}</div></dd></div>`).join("");
  $("range").textContent=`${mdhm(F.t)} – ${mdhm(L.t)}`;
  { const j=jst(L.t); $("when").textContent= j.getUTCDate()===jst(new Date()).getUTCDate() ? hm(L.t) : `${j.getUTCMonth()+1}/${j.getUTCDate()} ${hm(L.t)}`; }
  $("v-hum").textContent=`${last("hum").hum??"—"}%`;
  $("v-pres").textContent=`${fmt(last("pres").pres)} hPa`;
  $("v-wind").textContent=`${DIRS[last("wind").dir]??"—"} ${fmt(last("wind").wind)} m/s`;
  $("v-sun").textContent=`計 ${(sunTot/60).toFixed(1)} 時間`;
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
    s+=`<text x="${x(t)}" y="${H-6}" text-anchor="middle"${h===0?' class="lbl"':''}>${h===0?`${j.getUTCMonth()+1}/${j.getUTCDate()}`:`${h}時`}</text>`;
    if(h===0) s+=`<line x1="${x(t)}" x2="${x(t)}" y1="${M.t}" y2="${H-M.b}" stroke="var(--sub)" stroke-width="1" stroke-dasharray="2 3"/>`; }
  s+=`<line x1="${M.l}" x2="${W-M.r}" y1="${H-M.b}" y2="${H-M.b}" stroke="var(--ink)" stroke-width="1"/>`;
  if(c.type==="bar"){ const bw=Math.max(1.2,(W-M.l-M.r)/D.length-1.5);
    D.forEach(d=>{ const v=d[c.key]; if(!v) return; s+=`<rect x="${x(d.t.getTime())-bw/2}" y="${y(v)}" width="${bw}" height="${y(lo)-y(v)}" fill="${c.color}"/>`; });
  } else { let p="",on=false; D.forEach(d=>{ const v=d[c.key]; if(v==null){on=false;return;} p+=(on?"L":"M")+x(d.t.getTime()).toFixed(1)+","+y(v).toFixed(1); on=true; });
    s+=`<path d="${p}" fill="none" stroke="${c.color}" stroke-width="${c.labels?2.4:1.6}" stroke-linejoin="round" stroke-linecap="round"/>`; }
  if(c.labels){ const mx=extreme(c.key,(a,b)=>a>b), mn=extreme(c.key,(a,b)=>a<b), L=last(c.key);
    [[mx,"最高",-10],[mn,"最低",20]].forEach(([d,lb,dy])=>{ const X=x(d.t.getTime()), Y=y(d[c.key]); const an=X>W-M.r-60?"end":X<M.l+50?"start":"middle";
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
  tip.innerHTML=`<div class="t">${mdhm(d.t)}</div>`+row("気温",fmt(d.temp)+"℃")+row("降水（10分）",fmt(d.rain)+"mm")+row("降水（積算）",fmt(d.cum)+"mm")+
    row("湿度",(d.hum??"—")+"%","hum")+row("海面気圧",fmt(d.pres)+"hPa","pres")+row("風",`${DIRS[d.dir]??"—"} ${fmt(d.wind)}m/s`,"wind")+row("日照",(d.sun??"—")+"分","sun");
  tip.style.display="block";
  const tw=tip.offsetWidth, th=tip.offsetHeight; let lx=e.clientX+16; if(lx+tw>innerWidth-8) lx=e.clientX-tw-16; let ly=e.clientY-th-14; if(ly<8) ly=e.clientY+18;
  tip.style.left=lx+"px"; tip.style.top=ly+"px";
}
function unhover(){ tip.style.display="none"; charts.forEach(k=>{ $(k.svg.id+"-x")?.setAttribute("visibility","hidden"); $(k.svg.id+"-p")?.setAttribute("visibility","hidden"); }); }

function renderTable(){
  const rows=[...D].reverse().map(d=>`<tr><td>${mdhm(d.t)}</td><td>${fmt(d.temp)}</td><td>${d.hum??"—"}</td><td>${fmt(d.pres)}</td><td>${DIRS[d.dir]??"—"}</td><td>${fmt(d.wind)}</td><td>${fmt(d.rain)}</td><td>${fmt(d.cum)}</td><td>${d.sun??"—"}</td></tr>`).join("");
  $("tbl").innerHTML=`<thead><tr><th>日時</th><th>気温 ℃</th><th>湿度 %</th><th>気圧 hPa</th><th>風向</th><th>風速 m/s</th><th>降水 mm</th><th>積算 mm</th><th>日照 分</th></tr></thead><tbody>${rows}</tbody>`;
}

// ---------- forecast render ----------
const WK="日月火水木金土";
const zen=x=>String(x??"").replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0));
const clean=x=>zen(x).replace(/　海上　では　/g,"、海上では").replace(/　/g,"");
const icon=c=>{ const k=String(c||"")[0]; return `<svg viewBox="0 0 40 40" aria-hidden="true">${k==="1"?ICON.sun:k==="2"?ICON.cloud:k==="4"?ICON.snow:k==="3"?ICON.rain:""}</svg>`; };
const ymd=s=>String(s).slice(0,10);
const jstDate=d=>{ const j=jst(d); return `${j.getUTCFullYear()}-${pad(j.getUTCMonth()+1)}-${pad(j.getUTCDate())}`; };
function dayName(s){ const diff=Math.round((Date.parse(ymd(s))-Date.parse(todayStr()))/864e5); const d=new Date(ymd(s)+"T00:00:00Z");
  return {lab:diff===0?"今日":diff===1?"明日":diff===2?"明後日":"", md:`${d.getUTCDate()}日(${WK[d.getUTCDay()]})`, dow:d.getUTCDay()}; }
function renderFc(){
  $("outlook").hidden=!FC; if(!FC) return;
  const today=todayStr(), temps=FC.temps||[], week=FC.week||[];
  const obsToday=()=>{ const v=D.filter(d=>d.temp!=null&&jstDate(d.t)===today).map(d=>d.temp); return v.length?[String(Math.round(Math.min(...v))),String(Math.round(Math.max(...v)))]:null; };
  const mm=date=>{ const w=week.find(x=>ymd(x.date)===date&&x.max!==""); if(w) return [w.min,w.max]; if(date<today) return null; if(date===today) return obsToday();
    const a=temps.filter(t=>ymd(t.time)===date), mn=a.find(t=>String(t.time).slice(11,13)==="00"), mx=a.find(t=>String(t.time).slice(11,13)==="09"); return mn&&mx&&mn.temp!==""?[mn.temp,mx.temp]:null; };
  $("days").innerHTML=FC.days.map(d=>{ const dn=dayName(d.date), t=mm(ymd(d.date));
    return `<div class="day"><div class="d">${esc(dn.lab)} ${esc(dn.md)}</div>${icon(d.code)}<div class="w">${esc(clean(d.weather))}</div>${t?`<div class="t"><span class="mx">${esc(t[1])}℃</span> / <span class="mn">${esc(t[0])}℃</span></div>`:""}<div class="s">${esc(clean(d.wind))}</div></div>`; }).join("");
  $("poparea").textContent=`6時間ごと・${FC.weekArea&&!FC.area.includes(FC.weekArea)&&FC.weekArea.length<8?FC.weekArea:""}${FC.area}`;
  const pops=FC.pops.filter(p=>Date.parse(p.time)+6*3600e3>Date.now());
  $("pops").innerHTML=pops.length?pops.map(p=>{ const h=Number(String(p.time).slice(11,13)), dn=dayName(p.time), v=Number(p.pop)||0;
    return `<div class="pr"><span>${esc(dn.lab||dn.md)} ${h}–${h+6}時</span><i><b style="width:${Math.max(0,Math.min(100,v))}%"></b></i><em>${p.pop===""?"—":esc(p.pop)+"%"}</em></div>`; }).join(""):`<p class="note">表示できる予報がありません。</p>`;
  $("weekarea").textContent=`${FC.weekArea}${FC.weekTemp?`・気温は${FC.weekTemp}`:""}`;
  $("week").innerHTML=week.map(w=>{ const dn=dayName(w.date), t=mm(ymd(w.date));
    return `<div class="wd"><div class="d${dn.dow===0?" sun":dn.dow===6?" sat":""}">${esc(dn.md)}</div>${icon(w.code)}<div class="t">${t?`<span class="mx">${esc(t[1])}</span> / <span class="mn">${esc(t[0])}</span>`:"—"}</div><div class="p">${w.pop===""?"—":esc(w.pop)+"%"}</div></div>`; }).join("");
  $("wkwrap").hidden=!week.length;
  const ov=zen(FC.overview).split(/\n+/).map(x=>x.trim().replace(/^　+/,"")).filter(Boolean);
  $("ov").innerHTML=ov.map(x=>`<p>${esc(x)}</p>`).join(""); $("ovwrap").hidden=!ov.length;
  const at=d=>{ const t=new Date(d); return isNaN(t)?"":`${md(t)} ${hm(t)}`; };
  $("fcnote").textContent=`${FC.office} ${at(FC.reportDatetime)} 発表の予報${FC.overviewAt?`（天気概況は ${at(FC.overviewAt)} 発表）`:""}。気温は 最高 / 最低。`;
}

function renderAll(){
  if(D.length<2){ $("status").textContent="この地点の観測データがありません。"; return; }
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
{ const ptr=$("ptr"), ic=ptr.firstElementChild, TH=80; let x0=0,y0=null,dy=0,on=false;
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
$("pref").innerHTML=`<option value="">地域から選ぶ</option>`+Object.entries(PREF).map(([k,v])=>`<option value="${k}">${v}</option>`).join("");
$("pref").onchange=()=>{ $("q").value=""; renderList(); };
$("list").onclick=e=>{ const b=e.target.closest("button[data-c]"); if(b) choose(b.dataset.c); };
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible"&&ST&&D.length&&Date.now()-D[D.length-1].t.getTime()>20*60e3) load(); });

ST=store.get();
if(ST&&ST.code){ $("app").hidden=false; load(); } else openPicker(true);
loadConsts().then(()=>{ if(!$("pick").hidden) renderList(); }).catch(()=>{ if(!$("pick").hidden) $("list").innerHTML=`<li class="note">地点一覧を読み込めませんでした。通信状態を確認してください。</li>`; });
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
}
