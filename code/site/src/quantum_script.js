const D=JSON.parse(document.getElementById('data').textContent);
const S=D.stats,SP=D.space;const {C,base,mk,fmt,yearTick,axisTitle,onTheme}=SDS;
const fp=p=>p<0.001?'<0.001':Number(p).toFixed(3),f2=v=>Number(v).toFixed(2),f1=v=>Number(v).toFixed(1),neg=s=>String(s).replace('-','−');
const ev=S.events,EV=l=>ev.find(e=>e.label===l);
const wil=EV('Willow chip'),hua=EV('Nvidia CEO remark'),maj=EV('Majorana 1');


const RS=S.q3_rev_annual_m,shareOf=(y,f)=>100*RS[y][f]/Object.values(RS[y]).reduce((a,b)=>a+b,0);

const QM=(()=>{const o={};for(const [m,v] of Object.entries(D.FAI)){if(v==null)continue;const y=m.slice(0,4),q=Math.floor((+m.slice(5,7)-1)/3)+1,k=`${y}Q${q}`;(o[k]=o[k]||[]).push(v)}const r={};for(const k in o)r[k]=o[k].reduce((a,b)=>a+b,0)/o[k].length;return r})();
const revQ=Object.keys(S.rev_total_m);
const fedTot=Object.values(S.fed_by_firm_total_m).reduce((a,b)=>a+b,0);

/* ---------- findings ---------- */



/* ---------- Q1 ---------- */
const EVM={'2019-10':'Sycamore','2024-12':'Willow','2025-01':'Nvidia CEO','2025-02':'Majorana 1'};
function drawQ1(){
  const c=C();const X=Object.keys(D.FAI);
  document.getElementById('lg-q1').innerHTML=[[c.s1,'Field Attention Index'],[c.s2,'Firm Attention Index (IonQ, Rigetti, D-Wave)'],[c.bad,'Prespecified event month']].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-q1',{type:'line',data:{labels:X,datasets:[
    {label:'Field Attention Index',data:X.map(m=>D.FAI[m]),borderColor:c.s1,backgroundColor:c.s1,borderWidth:2,tension:.15,pointRadius:X.map(m=>EVM[m]?5:0),pointBackgroundColor:c.bad,pointBorderColor:c.bad},
    {label:'Firm Attention Index',data:X.map(m=>D.FIRM[m]),borderColor:c.s2,backgroundColor:c.s2,borderWidth:1.6,pointRadius:0,tension:.15}]},
    options:base(c,{scales:{x:{ticks:{callback:yearTick}},y:{title:axisTitle(c,'z-score')}},plugins:{tooltip:{callbacks:{afterTitle:it=>EVM[it[0].label]?'Event: '+EVM[it[0].label]:''}}}})});
}

document.getElementById('t-top').innerHTML='<div class="tablewrap"><table><thead><tr><th>Month</th><th class="num">Field index</th><th>Prespecified event</th></tr></thead><tbody>'+S.q1_top_months.map(([m,v])=>`<tr><td>${EVM[m]?'<b>'+m+'</b>':m}</td><td class="num">${f2(v)}</td><td>${EVM[m]||''}</td></tr>`).join('')+'</tbody></table></div>';



/* ---------- Q2 ---------- */
const FIRMS=['IonQ','Rigetti','D-Wave','QCI'];
function drawRev(){
  const c=C();const cols=[c.s1,c.s2,c.s3,c.s7];
  document.getElementById('lg-rev').innerHTML=FIRMS.map((f,i)=>`<span><i class="sw dot" style="background:${cols[i]}"></i>${f==='QCI'?'Quantum Computing Inc':f}</span>`).join('')+`<span><i class="sw dot" style="background:${c.ink2}"></i>Field attention (right axis)</span>`;
  mk('c-rev',{type:'bar',data:{labels:revQ,datasets:[...FIRMS.map((f,i)=>({label:f,data:revQ.map(q=>S.rev_by_firm_m[f][q]),backgroundColor:cols[i],borderRadius:1,stack:'r',yAxisID:'y'})),
    {type:'line',label:'Field attention',data:revQ.map(q=>QM[q]),borderColor:c.ink2,backgroundColor:c.ink2,borderWidth:2,pointRadius:2,yAxisID:'y2'}]},
    options:base(c,{scales:{x:{stacked:true,ticks:{callback:function(v){const l=this.getLabelForValue(v);return l.endsWith('Q1')?l.slice(0,4):''}}},y:{stacked:true,title:axisTitle(c,'US$ millions')},y2:{position:'right',grid:{display:false},title:axisTitle(c,'z-score'),ticks:{color:c.muted}}}})});
}
function drawSEC(){
  const c=C();const R=S.sec;const yrs=R.map(r=>String(r.year));
  mk('c-sec',{type:'bar',data:{labels:yrs,datasets:[{label:'10-K hits',data:R.map(r=>r.k10),backgroundColor:c.s1,borderRadius:2,yAxisID:'y'},{type:'line',label:'All forms',data:R.map(r=>r.all),borderColor:c.s2,backgroundColor:c.s2,borderWidth:2,pointRadius:2,yAxisID:'y2'}]},
    options:base(c,{scales:{y:{title:axisTitle(c,'10-K hits')},y2:{position:'right',grid:{display:false},title:axisTitle(c,'all forms'),ticks:{color:c.muted}}}})});
}
document.getElementById('t-fed').innerHTML='<div class="tablewrap" style="margin:8px 0 10px"><table><thead><tr><th>Firm</th><th class="num">US$m</th></tr></thead><tbody>'+Object.entries(S.fed_by_firm_total_m).map(([f,v])=>`<tr><td>${f==='QCI'?'Quantum Computing Inc':f}</td><td class="num">${v.toFixed(2)}</td></tr>`).join('')+`<tr><td><b>Total</b></td><td class="num"><b>${fedTot.toFixed(2)}</b></td></tr></tbody></table></div>`;



/* ---------- Q3 ---------- */
const WS=S.q3_wiki_share;
document.getElementById('t-share').innerHTML='<div class="tablewrap"><table><thead><tr><th>Year</th><th class="num">IonQ revenue</th><th class="num">Rigetti</th><th class="num">D-Wave</th><th class="num">QCI</th><th class="num">IonQ reading</th><th class="num">Rigetti</th><th class="num">D-Wave</th></tr></thead><tbody>'+
 [2022,2023,2024,2025,2026].map(y=>`<tr><td>${y}</td>${RS[y]?FIRMS.map(f=>`<td class="num">${Math.round(shareOf(y,f))}%</td>`).join(''):'<td class="num">·</td><td class="num">·</td><td class="num">·</td><td class="num">·</td>'}${['IonQ','Rigetti','D-Wave'].map(f=>`<td class="num">${Math.round(WS[y][f])}%</td>`).join('')}</tr>`).join('')+'</tbody></table></div>';
const [ftop,fshare]=S.q3_fed_top_share;


/* ---------- Q4 ---------- */
const rowsEv=[wil,EV('Willow chip (alt day 0)'),hua,EV('Nvidia CEO remark (alt day 0)'),maj,EV('Majorana 1 (alt day 0)')];
document.querySelector('#t-ev tbody').innerHTML=rowsEv.map(e=>{const alt=e.label.includes('alt');const sig=Math.abs(e.t01)>=1.96;return `<tr${alt?' style="opacity:.7"':''}><td>${e.label}</td><td>${e.t0}</td><td class="num">${sig?'<b>':''}${neg(fmt(e.c01,2))}${sig?'</b>':''}</td><td class="num">${neg(e.t01)}</td><td class="num">${e.p01_bh!=null?(e.p01_bh<0.001?'<0.001':e.p01_bh.toFixed(3)):'·'}</td><td class="num">${neg(fmt(e.c05,2))}</td><td class="num">${neg(e.t05)}</td><td class="num">${neg(fmt(e.pre,2))}</td><td class="num">${neg(fmt(e.q_c01,2))}</td></tr>`}).join('');
function drawMk(){
  const c=C();const M=D.market;let a=0,b=0;const X=M.map(r=>r.m),B=M.map(r=>(a+=r.b,a)),SPc=M.map(r=>(b+=r.sp,b));
  document.getElementById('lg-mk').innerHTML=[[c.s1,'Quantum basket'],[c.ink2,'S&P 500']].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-mk',{type:'line',data:{labels:X,datasets:[{label:'Quantum basket',data:B,borderColor:c.s1,backgroundColor:c.s1,borderWidth:2,pointRadius:0,tension:.1},{label:'S&P 500',data:SPc,borderColor:c.ink2,backgroundColor:c.ink2,borderWidth:1.5,pointRadius:0,tension:.1}]},
    options:base(c,{scales:{x:{ticks:{callback:yearTick}},y:{title:axisTitle(c,'cumulative log return')}}})});
}







const src=[
 ['Analysis plan (code/quantum/PLAN.md, 13 Nov 2026)','code/quantum/PLAN.md'],
 ['Google Trends, United States: quantum computing','https://trends.google.com/trends/explore?geo=US&q=quantum%20computing'],
 ['Wikimedia REST pageviews API','https://wikimedia.org/api/rest_v1/'],
 ['Hacker News Search API (Algolia)','https://hn.algolia.com/api'],
 ['Yahoo Finance chart data','https://finance.yahoo.com/quote/IONQ/'],
 ['SEC XBRL company facts API','https://www.sec.gov/search-filings/edgar-application-programming-interfaces'],
 ['SEC EDGAR full text search','https://efts.sec.gov/LATEST/search-index?q=%22quantum%20computing%22'],
 ['USAspending.gov federal award data (API v2)','https://api.usaspending.gov/'],
 ['Arute et al. (2019) Quantum supremacy using a programmable superconducting processor, Nature 574, 505–510','https://doi.org/10.1038/s41586-019-1666-5'],
 ['Google: Meet Willow, our state-of-the-art quantum chip (9 Dec 2024)','https://blog.google/technology/research/google-willow-quantum-chip/'],
 ['Axios: Quantum computing stock bubble pops after Nvidia CEO warning (8 Jan 2025)','https://www.axios.com/2025/01/08/quantum-computing-stock-nvidia-jensen-huang'],
 ['Microsoft: Microsoft unveils Majorana 1 (19 Feb 2025)','https://azure.microsoft.com/en-us/blog/quantum/2025/02/19/microsoft-unveils-majorana-1-the-worlds-first-quantum-processor-powered-by-topological-qubits/'],
 ['The Quantum Insider: IonQ completes acquisition of Capella Space (15 Jul 2025)','https://thequantuminsider.com/2025/07/15/ionq-completes-acquisition-of-capella-space/'],
 ['Business Wire: IonQ completes acquisition of Oxford Ionics (17 Sep 2025)','https://www.businesswire.com/news/home/20250917776178/en/ionq-completes-acquisition-of-oxford-ionics-rapidly-accelerating-its-quantum-computing-roadmap']
];
document.getElementById('src').innerHTML=src.map(([t,u])=>`<li><a href="${u}"${u.startsWith('http')?' target="_blank" rel="noopener"':''}>${t}</a></li>`).join('');

onTheme(()=>{drawQ1();drawRev();drawSEC();drawMk()});
