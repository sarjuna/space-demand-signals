
const D=JSON.parse(document.getElementById('data').textContent);
const S=D.stats;
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const fmt=(v,d=1)=>(v>0?'+':'')+v.toFixed(d);
const charts={};
function C(){return{ink:css('--ink'),ink2:css('--ink-2'),muted:css('--muted'),grid:css('--grid'),axis:css('--axis'),surface:css('--surface'),s1:css('--s1'),s2:css('--s2'),s3:css('--s3'),s4:css('--s4'),s7:css('--s7'),bad:css('--bad'),good:css('--good'),accent:css('--accent')}}
function base(c,extra={}){
  const o={responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},
  plugins:{legend:{display:false},tooltip:{backgroundColor:c.surface,titleColor:c.ink,bodyColor:c.ink2,borderColor:c.axis,borderWidth:1,padding:10,titleFont:{family:'IBM Plex Mono',size:12},bodyFont:{family:'IBM Plex Sans',size:12.5},boxPadding:4}},
  scales:{x:{grid:{display:false},border:{color:c.axis},ticks:{color:c.muted,font:{family:'IBM Plex Mono',size:11},maxRotation:0,autoSkip:true,autoSkipPadding:14}},
          y:{grid:{color:c.grid},border:{display:false},ticks:{color:c.muted,font:{family:'IBM Plex Mono',size:11}}}}};
  return deepMerge(o,extra)}
function deepMerge(a,b){for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&!(b[k] instanceof Function)){a[k]=deepMerge(a[k]||{},b[k])}else a[k]=b[k]}return a}
function mk(id,cfg){if(charts[id])charts[id].destroy();charts[id]=new Chart(document.getElementById(id),cfg)}

/* ---------- findings ---------- */





/* ---------- RQ1 ---------- */
let view='idx';
function drawIndex(){
  const c=C();const X=D.PAI.x;
  const al=(s)=>{const m=Object.fromEntries(s.x.map((x,i)=>[x,s.y[i]]));return X.map(x=>m[x]??null)};
  const L=D.launch_table;const lm={},fm={};
  L.forEach(r=>{const m=r.date.slice(0,7);(r.success?lm:fm)[m]=(r.success?lm:fm)[m]||[];(r.success?lm:fm)[m].push(r.flight+' · '+r.mission)});
  let ds=[],leg=[];
  if(view==='idx'){
    ds=[{label:'Public Attention Index',data:al(D.PAI),borderColor:c.s1,backgroundColor:c.s1,borderWidth:2,pointRadius:0,tension:.15},
        {label:'NewSpace Attention Index',data:al(D.CAI),borderColor:c.s2,backgroundColor:c.s2,borderWidth:2,pointRadius:0,tension:.15}];
    leg=[[c.s1,'Public Attention Index'],[c.s2,'NewSpace Attention Index']];
  }else{
    const Z=view==='pai'?D.PAIZ:D.CAIZ;const cols=[c.s1,c.s2,c.s3,c.s4,c.s7,c.ink2,c.muted,c.accent,c.bad];
    ds=Object.keys(Z).map((k,i)=>({label:k,data:al(Z[k]),borderColor:cols[i%cols.length],backgroundColor:cols[i%cols.length],borderWidth:1.5,pointRadius:0,tension:.15}));
    leg=Object.keys(Z).map((k,i)=>[cols[i%cols.length],k]);
  }
  const yMin=-2.6;
  ds.push({type:'scatter',label:'Orbital launch (success)',data:X.map(x=>lm[x]?yMin:null),pointStyle:'triangle',rotation:0,pointRadius:X.map(x=>lm[x]?5:0),borderColor:c.ink2,backgroundColor:c.ink2,showLine:false,_info:lm});
  ds.push({type:'scatter',label:'Launch failure',data:X.map(x=>fm[x]?yMin:null),pointStyle:'triangle',rotation:180,pointRadius:X.map(x=>fm[x]?6:0),borderColor:c.bad,backgroundColor:c.bad,showLine:false,_info:fm});
  document.getElementById('lg1').innerHTML=leg.map(([col,l])=>`<span><i class="sw" style="background:${col}"></i>${l}</span>`).join('')+`<span><i class="sw dot" style="background:${c.ink2}"></i>Orbital launch</span><span><i class="sw tri"></i>Launch failure</span>`;
  mk('c-index',{type:'line',data:{labels:X,datasets:ds},options:base(c,{
    scales:{y:{min:yMin-0.4,title:{display:true,text:'z-score',color:c.muted,font:{family:'IBM Plex Mono',size:11}}},x:{ticks:{callback:function(v){const l=this.getLabelForValue(v);return l.endsWith('-01')?l.slice(0,4):''},autoSkip:false}}},
    plugins:{tooltip:{filter:i=>i.raw!==null,callbacks:{label:(i)=>{const d=i.dataset;if(d._info){return (d._info[i.label]||[]).map(s=>(d.label.includes('fail')?'✕ ':'▲ ')+s)}return `${d.label}: ${i.raw.toFixed(2)}`}}}}})});
}
['idx','pai','nai'].forEach(v=>document.getElementById('v-'+v).onclick=()=>{view=v;['idx','pai','nai'].forEach(w=>document.getElementById('v-'+w).setAttribute('aria-pressed',w===v));drawIndex()});
const o=S.monthly_PAI_ols;

function drawYear(){
  const c=C();const A=D.annual;const yrs=A.map(a=>String(a.year));
  mk('c-launch-yr',{type:'bar',data:{labels:yrs,datasets:[{label:'Successful',data:A.map(a=>a.launches-a.fails),backgroundColor:c.s1,borderRadius:3,stack:'s'},{label:'Failed',data:A.map(a=>a.fails),backgroundColor:c.bad,borderRadius:3,stack:'s'}]},
    options:base(c,{scales:{x:{stacked:true},y:{stacked:true,title:{display:true,text:'launches',color:c.muted,font:{size:11}}}},plugins:{tooltip:{callbacks:{}}}})});
  mk('c-pai-yr',{type:'line',data:{labels:yrs,datasets:[{label:'Mean PAI',data:A.map(a=>a.PAI),borderColor:c.ink2,backgroundColor:c.s1,borderWidth:1,pointRadius:5,pointBorderColor:c.surface,pointBorderWidth:2,showLine:false}]},
    options:base(c,{scales:{x:{offset:true},y:{title:{display:true,text:'mean PAI (z)',color:c.muted,font:{size:11}}}},plugins:{tooltip:{callbacks:{label:i=>`Mean PAI ${i.raw.toFixed(2)}`}}}})});
}



/* ---------- RQ2 ---------- */
function drawC3(){
  const c=C();let cum=0;const pts=D.c3.map(r=>{cum+=r.ar;return {x:r.d,y:+cum.toFixed(3),date:r.date,ar:r.ar}});
  mk('c-c3',{type:'line',data:{labels:pts.map(p=>p.x),datasets:[{label:'Cumulative abnormal return',data:pts.map(p=>p.y),borderColor:c.s2,backgroundColor:c.s2,borderWidth:2,pointRadius:pts.map(p=>p.x>=-1&&p.x<=1?5:0),pointBackgroundColor:c.s2,pointBorderColor:c.surface,pointBorderWidth:2,tension:0}]},
    options:base(c,{scales:{y:{title:{display:true,text:'cumulative %',color:c.muted,font:{size:11}}},x:{title:{display:true,text:'trading days from 24 Aug 2023 (first session after landing)',color:c.muted,font:{size:11}}}},
    plugins:{tooltip:{callbacks:{title:i=>pts[i[0].dataIndex].date+' (day '+pts[i[0].dataIndex].x+')',label:i=>[`Daily AR ${fmt(pts[i.dataIndex].ar,2)}%`,`Cumulative ${fmt(i.raw,2)}%`]}}}})});
}
function drawXC(){
  const c=C();const xc=S.xcorr_dCAI_excess;const ks=Object.keys(xc).map(Number).sort((a,b)=>a-b);
  mk('c-xc',{type:'bar',data:{labels:ks.map(k=>(k>0?'+':'')+k),datasets:[{label:'r',data:ks.map(k=>xc[k].r),backgroundColor:ks.map(k=>xc[k].p<0.05?c.s1:'transparent'),borderColor:c.s1,borderWidth:1.5,borderRadius:3}]},
    options:base(c,{scales:{y:{min:-0.4,max:0.4,title:{display:true,text:'Pearson r',color:c.muted,font:{size:11}}},x:{title:{display:true,text:'k (months); positive = attention leads',color:c.muted,font:{size:11}}}},
    plugins:{tooltip:{callbacks:{label:i=>{const k=ks[i.dataIndex];return `r = ${xc[k].r.toFixed(3)}, p = ${xc[k].p.toFixed(3)}, n = ${xc[k].n}`}}}}})});
}
document.querySelector('#t-events tbody').innerHTML=D.events.map(e=>{const s1=Math.abs(e.t01)>=1.96,s5=Math.abs(e.t05)>=1.96;
 return `<tr><td>${e.label}</td><td class="mono">${e.t0}</td><td class="num ${s1?'sig':''}">${fmt(e.car01,2)}%</td><td class="num ${s1?'sig':'dim'}">${e.t01.toFixed(2)}</td><td class="num ${s5?'sig':''}">${fmt(e.car05,2)}%</td><td class="num ${s5?'sig':'dim'}">${e.t05.toFixed(2)}</td><td class="num dim">${fmt(e.pre,2)}%</td></tr>`}).join('');



/* ---------- RQ3 ---------- */
function drawParl(){
  const c=C();const Y=D.parl.years;const yrs=Y.map(y=>String(y.year));
  const ann={id:'reform',afterDraw(ch){const x=ch.scales.x;const i=yrs.indexOf('2020');if(i<0)return;const px=x.getPixelForValue(i)+(x.getPixelForValue(i+1)-x.getPixelForValue(i))*0.48;const ctx=ch.ctx;ctx.save();ctx.strokeStyle=c.muted;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(px,ch.chartArea.top);ctx.lineTo(px,ch.chartArea.bottom);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=c.muted;ctx.font='11px IBM Plex Mono';ctx.fillText('reform',px+4,ch.chartArea.top+12);ctx.restore()}};
  mk('c-ns',{type:'bar',data:{labels:yrs,datasets:[{label:'NewSpace share',data:Y.map(y=>+(y.ns_share*100).toFixed(1)),backgroundColor:Y.map(y=>y.year>=2021?c.s2:c.axis),borderRadius:3}]},
    options:base(c,{scales:{y:{min:0,max:40,title:{display:true,text:'% of space questions',color:c.muted,font:{size:11}}}},plugins:{tooltip:{callbacks:{label:i=>{const y=Y[i.dataIndex];return `${i.raw}% (${y.newspace} of ${y.space_q} questions)`}}}}}),plugins:[ann]});
  mk('c-vol',{type:'line',data:{labels:yrs,datasets:[{label:'per 1,000',data:Y.map(y=>+y.space_per_1000.toFixed(2)),borderColor:c.s1,backgroundColor:c.s1,borderWidth:2,pointRadius:4,pointBorderColor:c.surface,pointBorderWidth:2}]},
    options:base(c,{scales:{y:{min:0,title:{display:true,text:'per 1,000 questions',color:c.muted,font:{size:11}}}},plugins:{tooltip:{callbacks:{label:i=>{const y=Y[i.dataIndex];return `${i.raw} per 1,000 (${y.space_q} of ${y.all_q})`}}}}}),plugins:[ann]});
  const T=[['newspace','NewSpace',c.s2],['exploration_hsf','Exploration & crew',c.s1],['launch_infra','Launch & infrastructure',c.s7],['applications','Applications',c.s3],['other','Other',c.axis]];
  const E=D.parl.eras;
  const val=(e,k)=>k==='other'?(e.policy+e.sustain_security+e.international+e.budget_workforce+e.general):e[k];
  document.getElementById('lg-topic').innerHTML=T.map(t=>`<span><i class="sw dot" style="background:${t[2]}"></i>${t[1]}</span>`).join('');
  mk('c-topic',{type:'bar',data:{labels:E.map(e=>e.era),datasets:T.map(t=>({label:t[1],data:E.map(e=>+(val(e,t[0])/e.space_q*100).toFixed(1)),backgroundColor:t[2],borderColor:c.surface,borderWidth:{right:2},borderSkipped:false}))},
    options:base(c,{indexAxis:'y',interaction:{mode:'nearest',intersect:true},scales:{x:{stacked:true,max:100,grid:{color:c.grid,display:true},ticks:{callback:v=>v+'%'}},y:{stacked:true,grid:{display:false},ticks:{color:c.ink2,font:{family:'IBM Plex Sans',size:12}}}},
    plugins:{tooltip:{mode:'nearest',callbacks:{label:i=>`${i.dataset.label}: ${i.raw}%`}}}})});
}


/* ---------- RQ4 ---------- */
function drawFund(){
  const c=C();const fv=D.funding.filter(f=>/^\d{4}$/.test(f.year)&&!/YTD/.test(f.note));
  const vint=[...new Set(fv.map(f=>f.vintage))].sort();const cols=[c.s1,c.s2,c.s3,c.s7];
  const lab={'2023-08-26':'Aug 2023 (IANS)','2024-07-31':'Jul 2024 (Tele.net)','2025-01-06':'Jan 2025 (Reuters)','2026-07-29':'Jul 2026 (Entrepreneur)'};
  document.getElementById('lg-fund').innerHTML=vint.map((v,i)=>`<span><i class="sw dot" style="background:${cols[i]}"></i>${lab[v]||v}</span>`).join('');
  mk('c-fund',{type:'scatter',data:{datasets:vint.map((v,i)=>({label:lab[v]||v,data:fv.filter(f=>f.vintage===v).map(f=>({x:+f.year+(i-1.5)*0.09,y:f.usd,f})),backgroundColor:cols[i],borderColor:c.surface,borderWidth:2,pointRadius:7,pointHoverRadius:9}))},
    options:base(c,{interaction:{mode:'nearest',intersect:true},scales:{x:{type:'linear',min:2019.5,max:2025.5,grid:{display:false},ticks:{stepSize:1,callback:v=>Number.isInteger(v)?String(v):''}},y:{min:0,title:{display:true,text:'USD million',color:c.muted,font:{size:11}}}},
    plugins:{tooltip:{mode:'nearest',callbacks:{title:i=>i[0].raw.f.year+' funding',label:i=>[`$${i.raw.f.usd}M${i.raw.f.rounds?' · '+i.raw.f.rounds+' rounds':''}`,`${i.raw.f.pub}, ${i.raw.f.vintage}`,i.raw.f.note.includes('derived')?'derived from reported growth rate':'']}}}})});
}
function drawComm(){
  const c=C();const yrs=['2016','2017','2018','2019','2020','2021','2022','2023','2024','2025','2026'];const cnt={};
  D.payload_table.filter(p=>p.cls==='C').forEach(p=>{const y=p.date.slice(0,4);cnt[y]=cnt[y]||[];cnt[y].push(p.name+' ('+p.owner+')')});
  mk('c-comm',{type:'bar',data:{labels:yrs,datasets:[{label:'Commercial payloads',data:yrs.map(y=>(cnt[y]||[]).length),backgroundColor:yrs.map(y=>y==='2026'?c.axis:c.s3),borderRadius:3}]},
    options:base(c,{scales:{y:{min:0,ticks:{stepSize:2},title:{display:true,text:'satellites',color:c.muted,font:{size:11}}}},plugins:{tooltip:{callbacks:{label:i=>(cnt[yrs[i.dataIndex]]||['none']).concat(yrs[i.dataIndex]==='2026'?['(catalogue incomplete)']:[])}}}})});
}
const reg=D.funding.filter(f=>['applications','authorisations','all-time'].includes(f.year));
document.querySelector('#t-reg tbody').innerHTML=reg.map(r=>`<tr><td class="mono">${r.vintage}</td><td>${r.year==='all-time'?'Cumulative startup funding ('+r.src+')':r.year[0].toUpperCase()+r.year.slice(1)}<div class="dim" style="font-size:12px">${r.note}</div></td><td class="num">${r.year==='all-time'?'$'+r.usd+'M':r.usd}</td></tr>`).join('');


/* ---------- live tone ---------- */
function drawTone(){
  const c=C();const g=D.gdelt;
  mk('c-tone',{type:'bar',data:{labels:g.map(r=>r.d),datasets:[{label:'Tone',data:g.map(r=>r.tone),backgroundColor:g.map(r=>r.tone>=0?c.s1:c.s2),borderRadius:2}]},
   options:base(c,{scales:{y:{title:{display:true,text:'avg tone',color:c.muted,font:{size:11}}},x:{ticks:{callback:function(v){const l=this.getLabelForValue(v);return l.endsWith('-01')||l.endsWith('-15')?l.slice(5):''},autoSkip:false}}},plugins:{tooltip:{callbacks:{label:i=>`Tone ${i.raw.toFixed(2)}`}}}})});
  const v=g.map(r=>r.tone);
  
}

/* ---------- coverage ---------- */




/* ---------- sources ---------- */
const src=[
 ['Wikimedia REST pageviews API','https://wikimedia.org/api/rest_v1/'],
 ['Google Trends, India','https://trends.google.com/trends/explore?geo=IN&q=ISRO'],
 ['Digital Sansad, Lok Sabha questions','https://sansad.in/ls/questions/questions-and-answers'],
 ['GCAT launch and satellite catalogues (J. McDowell)','https://planet4589.org/space/gcat/'],
 ['Yahoo Finance chart data (NSE)','https://finance.yahoo.com/quote/%5ENSEI/'],
 ['GDELT DOC 2.0 API','https://api.gdeltproject.org/api/v2/doc/doc?query=isro&mode=timelinetone'],
 ['PIB: Cabinet approves space sector reforms (24 Jun 2020)','https://pib.gov.in/PressReleasePage.aspx?PRID=1633899'],
 ['Business Standard: Cabinet approves Indian Space Policy 2023 (6 Apr 2023)','https://business-standard.com/india-news/cabinet-gives-approval-to-indian-space-policy-2023-lays-roles-for-isro-123040601172_1.html'],
 ['PIB: Space FDI amendment (Feb 2024)','https://pib.gov.in/PressReleasePage.aspx?PRID=2007876'],
 ['ISRO: ₹1,000 crore VC fund approved (24 Oct 2024)','https://www.isro.gov.in/UnionCabinetapprovesestablishment_INSPACe.html'],
 ['Chandrayaan-3 landing time (18:04 IST, 23 Aug 2023)','https://thesouthfirst.com/news/604-pm-23-august-chandrayaan-3-all-set-to-soft-land-on-the-moon/']
].concat(D.funding.map(f=>[f.pub+' ('+f.vintage+')',f.url]).filter((v,i,a)=>a.findIndex(x=>x[1]===v[1])===i))
 .concat([['Millennium Post: Financing India\'s space future','https://www.millenniumpost.in/opinion/financing-indias-space-future-674267']]);
document.getElementById('src').innerHTML=src.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('');

/* ---------- render & theme ---------- */
function drawAll(){if(!window.Chart)return;Chart.defaults.font.family='IBM Plex Sans';drawIndex();drawYear();drawC3();drawXC();drawParl();drawFund();drawComm();drawTone()}
drawAll();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',drawAll);
new MutationObserver(drawAll).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
document.fonts&&document.fonts.ready.then(drawAll);
