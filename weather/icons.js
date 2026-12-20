// Weather icons. Atoms are drawn in a 40x40 box; combined icons are built by scaling atoms.
const ICON = {
  sun:`<circle cx="20" cy="20" r="7.5" fill="#d97757"/><g stroke="#d97757" stroke-width="2.6" stroke-linecap="round"><path d="M20 3.5v4M20 32.5v4M3.5 20h4M32.5 20h4M8.3 8.3l2.8 2.8M28.9 28.9l2.8 2.8M8.3 31.7l2.8-2.8M28.9 11.1l2.8-2.8"/></g>`,
  cloud:`<circle cx="26" cy="13" r="6" fill="#d97757"/><path d="M11 31h17.5a6.5 6.5 0 0 0 .4-13 9 9 0 0 0-17.2 2.6A5.2 5.2 0 0 0 11 31z" fill="#e8e6dc" stroke="#141413" stroke-width="1.6" stroke-linejoin="round"/>`,
  rain:`<path d="M11 24h17.5a6.5 6.5 0 0 0 .4-13 9 9 0 0 0-17.2 2.6A5.2 5.2 0 0 0 11 24z" fill="#d97757"/><g stroke="#6a9bcc" stroke-width="2.4" stroke-linecap="round"><path d="M13 29l-1.6 4M20 29l-1.6 4M27 29l-1.6 4"/></g>`,
  snow:`<path d="M11 24h17.5a6.5 6.5 0 0 0 .4-13 9 9 0 0 0-17.2 2.6A5.2 5.2 0 0 0 11 24z" fill="#d97757"/><g fill="#6a9bcc"><circle cx="13" cy="31" r="1.8"/><circle cx="20" cy="33" r="1.8"/><circle cx="27" cy="31" r="1.8"/></g>`
};
// the cloud alone (no sun behind it), used when a cloud is one half of a combined icon
const CLOUD_ONLY = `<path d="M11 31h17.5a6.5 6.5 0 0 0 .4-13 9 9 0 0 0-17.2 2.6A5.2 5.2 0 0 0 11 31z" fill="#e8e6dc" stroke="#141413" stroke-width="1.6" stroke-linejoin="round"/>`;
const ATOM = { S:ICON.sun, C:CLOUD_ONLY, C0:ICON.cloud, R:ICON.rain, N:ICON.snow };

// ---- JMA weather code -> structure ----
// "S" sun, "C" cloud, "C0" plain overcast, "R" rain, "N" snow.
// ["some",a,b]: mostly a, with b at times. ["then",a,b]: a, then b. ["or",a,b]: a or b.
const sm=(a,b)=>["some",a,b], th=(a,b)=>["then",a,b], or=(a,b)=>["or",a,b];
function wxSpec(code){
  const c=Number(code), d=Math.floor(c/100), n=c%100;
  if(d===1||d===2){
    const sunny=d===1, b=sunny?"S":"C", o=sunny?"C":"S", b0=sunny?"S":"C0";
    if(n===0) return b0;
    if(n===1) return sm(b,o);
    if(n<=3) return sm(b,"R"); if(n<=5) return sm(b,"N"); if(n===8) return sm(b,"R"); if(n<=7) return sm(b,or("R","N"));
    if(n===9) return "C0";
    if(n<=11) return th(b,o);
    if(n<=14) return th(b,"R"); if(n<=17) return th(b,"N"); if(n===18) return th(b,or("R","N")); if(n===19) return th(b,"R");
    if(sunny){
      if(n<=23) return sm("S","R"); if(n===24) return sm("S","N"); if(n<=28) return th("S","R");
      if(n===32) return sm("S","C"); if(n===40) return sm("S","R"); if(n===60||n===70) return sm("S",or("N","R")); if(n===81) return th("S",or("N","R"));
      return "S";
    }
    if(n<=22) return sm("C","R"); if(n===23) return sm("C","S"); if(n<=26) return th("C","R"); if(n<=30) return th("C","N");
    if(n===40) return sm("C","R"); if(n===50) return sm("C","N"); if(n===60||n===70) return sm("C",or("N","R")); if(n===81) return th("C",or("N","R"));
    return "C0";
  }
  if(d===3){
    const rn=or("R","N"), nr=or("N","R");
    const t={0:"R",1:sm("R","S"),2:sm("R","C"),3:sm("R","N"),4:rn,6:"R",8:"R",9:sm("R","N"),11:th("R","S"),13:th("R","C"),14:th("R","N"),15:th("R","N"),16:th(rn,"S"),17:th(rn,"C"),
      20:th("R","S"),21:th("R","C"),22:sm("R","N"),23:th("R","S"),24:th("R","S"),25:th("R","S"),26:th("R","N"),27:th("R","N"),28:"R",29:sm("R","N"),40:nr,50:"R",61:th(nr,"S"),71:th(nr,"C")};
    return t[n]||"R";
  }
  if(d===4){
    const t={0:"N",1:sm("N","S"),2:sm("N","C"),3:sm("N","R"),5:"N",6:"N",7:"N",9:sm("N","R"),11:th("N","S"),13:th("N","C"),14:th("N","R"),
      20:th("N","S"),21:th("N","C"),22:th("N","R"),23:th("N","R"),24:th("N","R"),25:"N",26:th("N","R"),27:sm("N","R"),50:"N"};
    return t[n]||"N";
  }
  return null;
}

// ---- drawing ----
// place an icon group so that the centre of its 40x40 box lands on (cx,cy), scaled by k
const put=(g,cx,cy,k)=>`<g transform="translate(${+(cx-20*k).toFixed(2)} ${+(cy-20*k).toFixed(2)}) scale(${k})">${g}</g>`;
const LINE="#b4b1a6"; // quiet grey shared by the "or" divider and the "then" arrow
const HALO=(cx,cy,r)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--bg)"/>`;
function wxGroup(sp){
  if(typeof sp==="string") return ATOM[sp];
  const [kind,a,b]=sp, A=wxGroup(a);
  // a small corner icon stays readable only as a single symbol, so "X or Y" there shows X
  if(kind==="some") return put(A,16,16,.82)+HALO(30.5,30.5,8.6)+put(wxGroup(Array.isArray(b)?b[1]:b),30.5,30.5,.5);
  if(kind==="or") return put(A,11.5,11.5,.6)+put(wxGroup(b),28.5,28.5,.6)+`<path d="M26 14L14 26" stroke="${LINE}" stroke-width="1.1" stroke-linecap="round"/>`;
  return "";
}
// returns the <svg> markup for a weather code ("tall" icons stack two weathers vertically)
function wxIcon(code,cls=""){
  const sp=wxSpec(code); if(!sp) return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"></svg>`;
  if(Array.isArray(sp)&&sp[0]==="then"){
    const slot=(x,cy,dir)=>Array.isArray(x)?put(wxGroup(x),20,cy+dir*1.5,.7):put(wxGroup(x),20,cy,.58);
    return `<svg class="${cls} tall" viewBox="0 0 40 64" aria-hidden="true">${slot(sp[1],12,1)}<path d="M20 28.5v6M17.6 32.2L20 34.6l2.4-2.4" fill="none" stroke="${LINE}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>${slot(sp[2],52,-1)}</svg>`;
  }
  return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true">${wxGroup(sp)}</svg>`;
}
