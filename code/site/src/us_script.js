const D=JSON.parse(document.getElementById('data').textContent);
const S=D.stats;const {C,base,mk,fmt,yearTick,axisTitle,onTheme}=SDS;
const A=D.annual;
const ev=D.events;

const hnE=S.hn_events;const HE=l=>hnE.find(e=>e.label.startsWith(l));

/* ---------- findings ---------- */

const g=S.granger_ret_to_NAI,g2=S.granger_NAI_to_ret,GS=S.granger_by_source,WP=S.wiki_per_million,WR=S.wiki_vs_launch,RB=S.robust_noWiki;





/* ---------- RQ1 ---------- */
let view='idx';
function drawIndex(){
  const c=C();const X=D.PAI.x;const al=s=>{const m=Object.fromEntries(s.x.map((x,i)=>[x,s.y[i]]));return X.map(x=>m[x]??null)};
  let ds=[],leg=[];
  if(view==='idx'){ds=[{label:'Public Attention Index',data:al(D.PAI),borderColor:c.s1,backgroundColor:c.s1,borderWidth:2,pointRadius:0,tension:.15},{label:'NewSpace Attention Index',data:al(D.NAI),borderColor:c.s2,backgroundColor:c.s2,borderWidth:2,pointRadius:0,tension:.15}];leg=[[c.s1,'Public Attention Index'],[c.s2,'NewSpace Attention Index']]}
  else{const Z=view==='pai'?D.PAIZ:D.NAIZ;const cols=[c.s1,c.s2,c.s3,c.s4,c.s7,c.ink2];ds=Object.keys(Z).map((k,i)=>({label:k,data:al(Z[k]),borderColor:cols[i%cols.length],backgroundColor:cols[i%cols.length],borderWidth:1.5,pointRadius:0,tension:.15}));leg=Object.keys(Z).map((k,i)=>[cols[i%cols.length],k])}
  document.getElementById('lg1').innerHTML=leg.map(([col,l])=>`<span><i class="sw" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-index',{type:'line',data:{labels:X,datasets:ds},options:base(c,{scales:{y:{title:axisTitle(c,'z-score')},x:{ticks:{callback:yearTick,autoSkip:false}}},plugins:{tooltip:{filter:i=>i.raw!==null,callbacks:{label:i=>`${i.dataset.label}: ${i.raw.toFixed(2)}`}}}})});
}
['idx','pai','nai'].forEach(v=>document.getElementById('v-'+v).onclick=()=>{view=v;['idx','pai','nai'].forEach(w=>document.getElementById('v-'+w).setAttribute('aria-pressed',w===v));drawIndex()});
function drawWiki(){
  const c=C();const yrs=Object.keys(WP.NASA);const sets=[['NASA','NASA',c.s1],['SpaceX','SpaceX',c.s2],['Starlink','Starlink',c.s4],['SpaceX_Starship','Starship',c.s7],['United_States_Space_Force','Space Force',c.s3],['Rocket_Lab','Rocket Lab',c.ink2]];
  document.getElementById('lg-wiki').innerHTML=sets.map(([,l,col])=>`<span><i class="sw" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-wiki',{type:'line',data:{labels:yrs,datasets:sets.map(([k,l,col])=>({label:l,data:yrs.map(y=>{const v=WP[k][y];return v==null?null:v}),borderColor:col,backgroundColor:col,borderWidth:2,pointRadius:2.5,tension:0,spanGaps:false}))},
    options:base(c,{scales:{y:{type:'logarithmic',min:0.3,max:40,title:axisTitle(c,'views per million (log scale)'),ticks:{callback:v=>[0.3,0.5,1,2,5,10,20,40].some(t=>Math.abs(t-v)<1e-6)?v:''}}},plugins:{tooltip:{filter:i=>i.raw!=null,callbacks:{label:i=>`${i.dataset.label}: ${i.raw.toFixed(1)} per million`,footer:it=>it[0].label==='2026'?'2026 to October':''}}}})});
}
function drawLaunchM(){
  const c=C();const X=D.launches.x;const fm=Object.fromEntries(D.fails.x.map((x,i)=>[x,D.fails.y[i]]));const fl={};D.failures.forEach(f=>{const m=f.date.slice(0,7);(fl[m]=fl[m]||[]).push(f.lv+' · '+f.flight)});
  mk('c-lm',{type:'bar',data:{labels:X,datasets:[{label:'Launch attempts',data:D.launches.y,backgroundColor:X.map(x=>fm[x]?c.bad:c.s1),borderRadius:2}]},
    options:base(c,{scales:{x:{ticks:{callback:yearTick,autoSkip:false}},y:{title:axisTitle(c,'launches')}},plugins:{tooltip:{callbacks:{label:i=>[`${i.raw} orbital attempts`].concat((fl[i.label]||[]).map(s=>'✕ failure: '+s))}}}})});
}
function drawLY(){
  const c=C();const yrs=A.map(a=>String(a.year));
  document.getElementById('lg-ly').innerHTML=[[c.s1,'SpaceX'],[c.s3,'Other US commercial'],[c.s7,'Government (SLS, ORS)'],[c.axis,'Rocket Lab, launched from New Zealand (not in US total)']].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  const gov=A.map(a=>a.launches-a.spacex-a.other_com);
  mk('c-ly',{type:'bar',data:{labels:yrs,datasets:[{label:'SpaceX',data:A.map(a=>a.spacex),backgroundColor:c.s1,stack:'us',borderRadius:2},{label:'Other US commercial',data:A.map(a=>a.other_com),backgroundColor:c.s3,stack:'us',borderRadius:2},{label:'Government',data:gov,backgroundColor:c.s7,stack:'us',borderRadius:2},{label:'Rocket Lab (NZ)',data:A.map(a=>a.rocketlab_nz),backgroundColor:c.axis,stack:'nz',borderRadius:2}]},
    options:base(c,{scales:{x:{stacked:true},y:{stacked:true,title:axisTitle(c,'launch attempts')}},plugins:{tooltip:{callbacks:{footer:it=>{const a=A[it[0].dataIndex];return `US total ${a.launches}, failures ${a.fails} · mean PAI ${a.PAI.toFixed(2)}, NAI ${a.NAI.toFixed(2)}`}}}}})});
}




/* ---------- RQ2 ---------- */
function drawCum(){
  const c=C();const X=D.cum_ufo.x;const bm=Object.fromEntries(D.cum_excess.x.map((x,i)=>[x,D.cum_excess.y[i]]));const rel=v=>+((Math.exp(v)-1)*100).toFixed(1);
  document.getElementById('lg-cum').innerHTML=`<span><i class="sw" style="background:${c.s2}"></i>NewSpace basket</span><span><i class="sw" style="background:${c.s1}"></i>UFO space ETF</span>`;
  mk('c-cum',{type:'line',data:{labels:X,datasets:[{label:'NewSpace basket',data:X.map(x=>bm[x]!=null?rel(bm[x]):null),borderColor:c.s2,backgroundColor:c.s2,borderWidth:2,pointRadius:0},{label:'UFO ETF',data:D.cum_ufo.y.map(rel),borderColor:c.s1,backgroundColor:c.s1,borderWidth:2,pointRadius:0}]},
    options:base(c,{scales:{x:{ticks:{callback:yearTick,autoSkip:false}},y:{title:axisTitle(c,'cumulative return vs S&P 500, %')}},plugins:{tooltip:{filter:i=>i.raw!==null,callbacks:{label:i=>`${i.dataset.label}: ${fmt(i.raw,1)}%`}}}})});
}
function drawXC(){
  const c=C();const xc=S.xcorr_dNAI_exc;const ks=Object.keys(xc).map(Number).sort((a,b)=>a-b);
  mk('c-xc',{type:'bar',data:{labels:ks.map(k=>(k>0?'+':'')+k),datasets:[{label:'r',data:ks.map(k=>xc[k].r),backgroundColor:ks.map(k=>xc[k].p<0.05?c.s1:'transparent'),borderColor:c.s1,borderWidth:1.5,borderRadius:3}]},
    options:base(c,{scales:{y:{min:-0.4,max:0.4,title:axisTitle(c,'Pearson r')},x:{title:axisTitle(c,'k (months)')}},plugins:{tooltip:{callbacks:{label:i=>{const k=ks[i.dataIndex];return `r = ${xc[k].r.toFixed(3)}, p = ${xc[k].p.toFixed(3)}, n = ${xc[k].n}`}}}}})});
}
const sig=t=>Math.abs(t)>=1.96;
document.querySelector('#t-events tbody').innerHTML=ev.map(e=>{const cell=(v,t)=>`<td class="num ${sig(t)?'sig':''}">${v==null?'–':fmt(v,2)+'%'}</td><td class="num ${sig(t)?'sig':'dim'}">${t==null?'–':t.toFixed(2)}</td>`;
 return `<tr><td>${e.label}${e.excl&&e.excl!=='-'?` <span class="dim">(excl. ${e.excl})</span>`:''}</td><td class="mono" style="white-space:nowrap">${e.b_t0}</td><td class="num">${e.b_n}</td>${cell(e.b_c01,e.b_t01)}${cell(e.b_c05,e.b_t05)}${cell(e.u_c01,e.u_t01)}${cell(e.u_c05,e.u_t05)}</tr>`}).join('');
function drawWin(){
  const c=C();const w1=D.windows['SPACEX-IPO'],w2=D.windows['ARTEMIS-II'];const cum=w=>{let s=0;return w.map(r=>{s+=r.ar;return +s.toFixed(2)})};
  document.getElementById('lg-win').innerHTML=`<span><i class="sw" style="background:${c.s2}"></i>SpaceX IPO (12 Jun 2026)</span><span><i class="sw" style="background:${c.s1}"></i>Artemis II (t0 = 2 Apr 2026)</span>`;
  mk('c-win',{type:'line',data:{labels:w1.map(r=>r.k),datasets:[{label:'SpaceX IPO',data:cum(w1),borderColor:c.s2,backgroundColor:c.s2,borderWidth:2,pointRadius:w1.map(r=>r.k===0?5:0),pointBorderColor:c.surface,pointBorderWidth:2},{label:'Artemis II',data:cum(w2),borderColor:c.s1,backgroundColor:c.s1,borderWidth:2,pointRadius:w2.map(r=>r.k===0?5:0),pointBorderColor:c.surface,pointBorderWidth:2}]},
    options:base(c,{scales:{x:{title:axisTitle(c,'trading days from t0')},y:{title:axisTitle(c,'cumulative %')}},plugins:{tooltip:{callbacks:{title:i=>'day '+i[0].label,label:i=>{const w=i.datasetIndex?w2:w1;const r=w[i.dataIndex];return `${i.dataset.label}: ${fmt(i.raw,1)}% cumulative (${r.date}, daily ${fmt(r.ar,1)}%)`}}}}})});
}



/* ---------- RQ3 ---------- */
function drawBills(){
  const c=C();const R=S.bills_by_congress;const lab=R.map(r=>`${r.c}th`);const yrs={113:'2013–14',114:'2015–16',115:'2017–18',116:'2019–20',117:'2021–22',118:'2023–24',119:'2025–26'};
  mk('c-bills',{type:'bar',data:{labels:lab,datasets:[{label:'Commercial share',data:R.map(r=>+(r.com_share*100).toFixed(1)),backgroundColor:R.map(r=>r.c===119?c.axis:c.s2),borderRadius:3}]},
    options:base(c,{scales:{y:{min:0,title:axisTitle(c,'% of space indexed measures')}},plugins:{tooltip:{callbacks:{title:i=>`${R[i[0].dataIndex].c}th Congress (${yrs[R[i[0].dataIndex].c]})`,label:i=>{const r=R[i.dataIndex];return [`${r.commercial} of ${r.total} measures commercial (${i.raw}%)`,`${r.per_1000} space measures per 1,000 bills`,`excluding appropriations and commemorations: ${(r.com_share_subst*100).toFixed(0)}%`]}}}}})});
}
function drawFR(){
  const c=C();const R=D.fr;const yrs=R.map(r=>String(r.year));const oth=R.map(r=>r.n-r.FAA-r.FCC);
  document.getElementById('lg-fr').innerHTML=[[c.s1,'FAA'],[c.s3,'FCC'],[c.axis,'All other agencies']].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-fr',{type:'bar',data:{labels:yrs,datasets:[{label:'FAA',data:R.map(r=>r.FAA),backgroundColor:c.s1,stack:'a'},{label:'FCC',data:R.map(r=>r.FCC),backgroundColor:c.s3,stack:'a'},{label:'Other',data:oth,backgroundColor:c.axis,stack:'a'}]},
    options:base(c,{scales:{x:{stacked:true},y:{stacked:true,title:axisTitle(c,'documents')}},plugins:{tooltip:{callbacks:{footer:it=>{const r=R[it[0].dataIndex];return `Total ${r.n} · ${r.rule} rules, ${r.prop} proposed rules · US launches that year: ${r.launches??'n/a'}`}}}}})});
}
document.querySelector('#t-fr tbody').innerHTML=D.fr_sel.slice().reverse().map(r=>`<tr><td class="mono" style="white-space:nowrap">${r.date}</td><td>${r.type==='PropRule'?'Proposed rule':r.type==='Pres'?'Presidential':'Rule'}</td><td>${r.agency}</td><td>${r.title}</td></tr>`).join('');
document.querySelector('#t-bills tbody').innerHTML=D.bills_com.map(b=>`<tr><td class="mono" style="white-space:nowrap">${b.c}th</td><td class="mono" style="white-space:nowrap">${b.bill}</td><td>${b.title}</td></tr>`).join('');



/* ---------- RQ4 sentiment ---------- */
function roll(a,n){return a.map((v,i)=>{if(i<n-1)return null;const w=a.slice(i-n+1,i+1).filter(x=>x!=null);return w.length?+(w.reduce((p,x)=>p+x,0)/w.length).toFixed(4):null})}
function drawHN(){
  const c=C();const H=D.hn_us;const X=H.x;
  document.getElementById('lg-hnv').innerHTML=`<span><i class="sw dot" style="background:${c.s1}"></i>State programmes</span><span><i class="sw dot" style="background:${c.s2}"></i>NewSpace firms</span>`;
  mk('c-hnv',{type:'bar',data:{labels:X,datasets:[{label:'State',data:H.ns,backgroundColor:c.s1,stack:'a'},{label:'NewSpace',data:H.nn,backgroundColor:c.s2,stack:'a'}]},
    options:base(c,{scales:{x:{stacked:true,ticks:{callback:yearTick,autoSkip:false}},y:{stacked:true,title:axisTitle(c,'stories / month')}},plugins:{tooltip:{callbacks:{footer:it=>`Total ${H.n[it[0].dataIndex]} stories (some mention both)`}}}})});
  mk('c-hns',{type:'line',data:{labels:X,datasets:[{label:'Monthly mean',data:H.mean,borderColor:c.axis,backgroundColor:c.axis,borderWidth:1,pointRadius:0},{label:'12-month mean',data:roll(H.mean,12),borderColor:c.s7,backgroundColor:c.s7,borderWidth:2.5,pointRadius:0}]},
    options:base(c,{scales:{x:{ticks:{callback:yearTick,autoSkip:false}},y:{title:axisTitle(c,'VADER compound')}},plugins:{tooltip:{filter:i=>i.raw!=null,callbacks:{label:i=>`${i.dataset.label}: ${fmt(i.raw,3)}`}}}})});
  const E2=hnE.filter(e=>!isNaN(e.t)&&e.t!==null);
  mk('c-hne',{type:'bar',data:{labels:E2.map(e=>e.label),datasets:[{label:'Shift',data:E2.map(e=>+e.diff.toFixed(3)),backgroundColor:E2.map(e=>e.p<0.05?(e.diff<0?c.bad:c.s3):'transparent'),borderColor:E2.map(e=>e.diff<0?c.bad:c.s3),borderWidth:1.5,borderRadius:3,barThickness:12}]},
    options:base(c,{indexAxis:'y',interaction:{mode:'nearest',intersect:true},scales:{x:{min:-0.25,max:0.15,grid:{display:true,color:c.grid},title:axisTitle(c,'shift in mean VADER score')},y:{grid:{display:false},ticks:{color:c.ink2,font:{size:11.5},autoSkip:false}}},
      plugins:{tooltip:{callbacks:{label:i=>{const e=E2[i.dataIndex];const se=Math.abs(e.diff/(e.t||1e-9));return [`${e.date}: ${fmt(e.diff,3)} (95% CI ${fmt(e.diff-1.96*se,3)} to ${fmt(e.diff+1.96*se,3)})`,`t = ${e.t}, p = ${e.p}, ${e.wn} stories in window`,`volume ${e.vol_ratio}× the baseline daily rate`]}}}}}),
    plugins:[{id:'ci',afterDatasetsDraw(ch){const ctx=ch.ctx;const xs=ch.scales.x,ys=ch.scales.y;ctx.save();ctx.strokeStyle=C().ink2;ctx.lineWidth=1.25;E2.forEach((e,i)=>{const se=Math.abs(e.diff/(e.t||1e-9));const y=ys.getPixelForValue(i);const x1=xs.getPixelForValue(Math.max(xs.min,e.diff-1.96*se)),x2=xs.getPixelForValue(Math.min(xs.max,e.diff+1.96*se));ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.moveTo(x1,y-4);ctx.lineTo(x1,y+4);ctx.moveTo(x2,y-4);ctx.lineTo(x2,y+4);ctx.stroke()});const x0=xs.getPixelForValue(0);ctx.strokeStyle=C().muted;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(x0,ch.chartArea.top);ctx.lineTo(x0,ch.chartArea.bottom);ctx.stroke();ctx.restore()}}]});
}

const se=S.hn_sent_era,i7=HE('Starship IFT-7'),a2=HE('Artemis II'),i1=HE('Starship IFT-1'),d2=HE('Crew Dragon'),as=HE('Russian ASAT');


/* ---------- RQ5 ---------- */
function drawPL(){
  const c=C();const yrs=A.map(a=>String(a.year));
  document.getElementById('lg-pl').innerHTML=[[c.s4,'Starlink'],[c.s3,'Other commercial'],[c.s1,'Government (civil and defence)'],[c.axis,'Academic and other']].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-pl',{type:'bar',data:{labels:yrs,datasets:[{label:'Starlink',data:A.map(a=>a.starlink),backgroundColor:c.s4,stack:'p'},{label:'Other commercial',data:A.map(a=>a.com),backgroundColor:c.s3,stack:'p'},{label:'Government',data:A.map(a=>a.gov),backgroundColor:c.s1,stack:'p'},{label:'Academic/other',data:A.map(a=>a.oth),backgroundColor:c.axis,stack:'p'}]},
    options:base(c,{scales:{x:{stacked:true},y:{stacked:true,title:axisTitle(c,'satellites')}},plugins:{tooltip:{callbacks:{footer:it=>{const a=A[it[0].dataIndex];return `Total ${a.starlink+a.com+a.gov+a.oth}${a.year===2026?' (catalogue to July)':''}`}}}}})});
}
function drawFAA(){
  const c=C();const yrs=Object.keys(D.faa);const L={};D.launches.x.forEach((x,i)=>{const y=x.slice(0,4);L[y]=(L[y]||0)+D.launches.y[i]});L['2015']=20;
  document.getElementById('lg-faa').innerHTML=`<span><i class="sw dot" style="background:${c.s1}"></i>FAA licensed operations (fiscal year)</span><span><i class="sw dot" style="background:${c.s2}"></i>GCAT US launches (calendar year)</span>`;
  mk('c-faa',{type:'bar',data:{labels:yrs,datasets:[{label:'FAA licensed operations',data:yrs.map(y=>D.faa[y]),backgroundColor:c.s1,borderRadius:2},{label:'GCAT US launches',data:yrs.map(y=>L[y]),backgroundColor:c.s2,borderRadius:2}]},
    options:base(c,{scales:{y:{title:axisTitle(c,'count')}}})});
}
function drawCT(){
  const c=C();const K=D.contracts;const lab=K.fy.map((y,i)=>'FY'+y+(i===K.fy.length-1?'*':''));const fade=(col)=>K.fy.map((_,i)=>i===K.fy.length-1?col+'66':col);
  document.getElementById('lg-ct').innerHTML=[[c.s1,'SpaceX'],[c.s2,'Blue Origin'],[c.s3,`Other ${K.n-2} firms`]].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-ct',{type:'bar',data:{labels:lab,datasets:[{label:'SpaceX',data:K.spacex,backgroundColor:fade(c.s1),borderRadius:2},{label:'Blue Origin',data:K.blue,backgroundColor:fade(c.s2),borderRadius:2},{label:`Other ${K.n-2} firms`,data:K.others,backgroundColor:fade(c.s3),borderRadius:2}]},
    options:base(c,{scales:{x:{stacked:true},y:{stacked:true,title:axisTitle(c,'US$ millions')}},plugins:{tooltip:{callbacks:{footer:it=>{const i=it[0].dataIndex;return `Total $${K.total[i].toLocaleString()}m · SpaceX ${Math.round(100*K.spacex[i]/K.total[i])}% · firms with ≥$1m: ${K.nfirms_1m[i]}`}}}}})});
  document.getElementById('ct-top').innerHTML='<div class="tablewrap" style="margin:8px 0 10px"><table><thead><tr><th>Firm</th><th class="num">US$m</th></tr></thead><tbody>'+K.top.map(([f,v])=>`<tr><td>${f}</td><td class="num">${v.toLocaleString()}</td></tr>`).join('')+'</tbody></table></div>';
}
function drawSEC(){
  const c=C();const R=D.sec;const yrs=R.map(r=>String(r.year));
  mk('c-sec1',{type:'bar',data:{labels:yrs,datasets:[{label:'"space economy" hits',data:R.map(r=>r.spaceecon),backgroundColor:yrs.map(y=>y==='2026'?c.s2:c.s7),borderRadius:2}]},options:base(c,{scales:{y:{title:axisTitle(c,'hits')}}})});
  mk('c-sec2',{type:'bar',data:{labels:yrs,datasets:[{label:'"low Earth orbit" in 10-Ks',data:R.map(r=>r.leo10k),backgroundColor:c.s1,borderRadius:2}]},options:base(c,{scales:{y:{title:axisTitle(c,'hits')}}})});
}
const P5=S.payloads,sec=D.sec,secy=y=>sec.find(r=>r.year===y);


/* ---------- coverage ---------- */



const src=[
 ['GCAT launch and satellite catalogues (J. McDowell)','https://planet4589.org/space/gcat/'],
 ['Wikimedia REST pageviews API','https://wikimedia.org/api/rest_v1/'],
 ['Google Trends, United States','https://trends.google.com/trends/explore?geo=US&q=NASA'],
 ['Hacker News Search API (Algolia)','https://hn.algolia.com/api'],
 ['VADER sentiment (Hutto & Gilbert, 2014)','https://github.com/cjhutto/vaderSentiment'],
 ['GovTrack bill search (Library of Congress subjects)','https://www.govtrack.us/congress/bills/browse'],
 ['Federal Register API','https://www.federalregister.gov/developers/documentation/api/v1'],
 ['SEC EDGAR full text search','https://efts.sec.gov/LATEST/search-index?q=%22space%20economy%22'],
 ['Yahoo Finance chart data','https://finance.yahoo.com/quote/%5EGSPC/'],
 ['USAspending.gov federal award data (API v2)','https://api.usaspending.gov/'],
 ['FAA 2025 Aerospace Forecast: commercial space','https://www.faa.gov/data_research/aviation/aerospace_forecasts/2025-commercial-space.pdf'],
 ['Space Capital, Space Investment Quarterly Q4 2025','https://www.spacecapital.com/reports/space-investment-quarterly-q4-2025'],
 ['Via Satellite: Space Capital 2024 totals (23 Jan 2025)','https://satellitetoday.com/finance/2025/01/23/space-capital-tracks-rebound-in-space-investment-in-24-expects-more-interest-in-25'],
 ['Initial public offering of SpaceX (Wikipedia)','https://en.wikipedia.org/wiki/Initial_public_offering_of_SpaceX'],
 ['Office of Space Commerce: Executive Order of 13 Aug 2025','https://space.commerce.gov/president-trump-signs-executive-order-to-enable-competition-in-the-commercial-space-industry/'],
 ['Via Satellite: FCC adopts 5-year deorbit rule (29 Sep 2022)','https://www.satellitetoday.com/government-military/2022/09/30/fcc-adopts-5-year-rule-for-deorbiting-satellites/'],
 ['Intelsat 33e breakup (Wikipedia)','https://en.wikipedia.org/wiki/Intelsat_33e'],
 ['Space.com: Russian anti-satellite test (15 Nov 2021)','https://www.space.com/russia-anti-satellite-missile-test-first-of-its-kind'],
 ['Rocket Lab completes merger, begins trading (25 Aug 2021)','https://rocketlabcorp.com/updates/rocket-lab-completes-merger-with-vector-acquisition-corporation-to-become-publicly-traded-end-to-end-space-company/'],
 ['Planet closes business combination (Dec 2021)','https://investors.planet.com/news/news-details/2021/Planet-Announces-Closing-of-Business-Combination-with-dMY-Technology-Group-Inc.-IV/default.aspx'],
 ['Space stocks rise after inaugural Mars pledge (21 Jan 2025)','https://newsable.asianetnews.com/markets/space-stocks-already-reach-mars-as-trump-pursues-manifest-destiny-into-the-stars-rocket-lab-hits-record-high-sqg9av']
];
document.getElementById('src').innerHTML=src.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('');

onTheme(()=>{drawIndex();drawWiki();drawLaunchM();drawLY();drawCum();drawXC();drawWin();drawBills();drawFR();drawHN();drawPL();drawFAA();drawCT();drawSEC()});
