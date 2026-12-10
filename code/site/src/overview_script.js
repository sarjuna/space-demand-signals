const O=JSON.parse(document.getElementById('data').textContent);
const {C,base,mk,onTheme}=SDS;





const lab={yes:'t-yes',no:'t-no',mixed:'t-mixed'};


function bars(id,rows){const c=C();mk(id,{type:'bar',data:{labels:rows.map(r=>String(r.year)),datasets:[{label:'Orbital launch attempts',data:rows.map(r=>r.launches),backgroundColor:c.s1,borderRadius:3}]},
  options:base(c,{scales:{y:{beginAtZero:true,title:SDS.axisTitle(c,'launches')}},plugins:{tooltip:{callbacks:{label:i=>{const r=rows[i.dataIndex];return `${r.launches} attempts, ${r.fails} failed${r.year===2026?' (to October)':''}`}}}}})})}
onTheme(()=>{bars('c-in',O.in_annual);bars('c-us',O.us_annual)});

/* ---------- Space Signals Index ---------- */
const X=O.idx, NM={india:'India',us:'United States'};
const qlab=q=>q.replace(/(\d{4})Q(\d)/,'$1 Q$2');
const mlab=m=>new Date(m+'-01T00:00:00').toLocaleDateString('en-GB',{month:'short',year:'numeric'});
const sg=(v,d=1)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d);

const L={india:X.india.latest,us:X.us.latest};
document.getElementById('meta').innerHTML=`<span>Latest quarter <b>${qlab(L.us.quarter)}</b></span><span>Monthly data to <b>${mlab(X.us.last_month)}</b></span><span>Data pulled <b>${O.pulled}</b></span><span>Reported <b>by quarter</b></span>`;
// headline
 const qs=X.us.quarters;
let since=null;{const gi=X.india.q_gap,gu=X.us.q_gap;let k=qs.length-1;while(k>=0&&gi[k]>0&&gu[k]>0)k--;for(let j=k;j>=0;j--){if(gi[j]>0&&gu[j]>0){since=qs[j];break}}}
 // gap beyond ±5 points (half a standard deviation) counts as clearly ahead

// India's label is not robust: across seven reasonable constructions of the index its 2026 Q3 gap ranges from -8.4 to +15.2 points
// (Sathiaseelan, Attention without Capacity?, Table 10). Only the US label holds under every construction.
 












// consecutive quarters, ending just before the latest one, in which buildout was clearly ahead (gap below −TH)



// chart
const evPlugin={id:'ev',afterDatasetsDraw(ch,_,o){const {ctx,chartArea:a,scales:{x}}=ch;const c=C();ctx.save();ctx.font="11px 'IBM Plex Mono', monospace";
 (o.ev||[]).forEach(([m,t],i)=>{const k=ch.data.labels.indexOf(m);if(k<0)return;const px=x.getPixelForValue(k);ctx.strokeStyle=c.muted;ctx.setLineDash([3,3]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px,a.top+14+(i%2)*14);ctx.lineTo(px,a.bottom);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle=c.ink2;const w=ctx.measureText(t).width;let tx=px-w/2;tx=Math.max(a.left,Math.min(a.right-w,tx));ctx.fillText(t,tx,a.top+10+(i%2)*14)});ctx.restore()}};
const rgba=(h,a)=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
let cur='india';
function drawIdx(){const c=C(),d=X[cur];
 mk('c-idx',{type:'line',plugins:[evPlugin],data:{labels:d.month,datasets:[
  {label:'lo',data:d.att_lo,borderWidth:0,pointRadius:0,fill:false},
  {label:'hi',data:d.att_hi,borderWidth:0,pointRadius:0,fill:'-1',backgroundColor:rgba(c.s2,.12)},
  {label:'Attention',data:d.attention,borderColor:c.s2,borderWidth:2.2,pointRadius:0,fill:{target:3,above:rgba(c.s2,.22),below:rgba(c.s1,.18)}},
  {label:'Buildout',data:d.buildout,borderColor:c.s1,borderWidth:2.2,pointRadius:0,fill:false}]},
  options:base(c,{plugins:{ev:{ev:d.events},tooltip:{filter:i=>i.datasetIndex>1,callbacks:{title:t=>mlab(t[0].label),label:i=>`${i.dataset.label}: ${i.parsed.y.toFixed(1)}`,
   afterBody:t=>{const k=t[0].dataIndex;return `Gap: ${sg(d.attention[k]-d.buildout[k])}`}}}},
   scales:{x:{ticks:{callback:SDS.yearTick,autoSkip:false}},y:{title:SDS.axisTitle(c,'index (100 = 2016–25 average)')}}})});
 const r=d.robustness;
 }
document.querySelectorAll('#idx-seg button').forEach(b=>b.addEventListener('click',()=>{cur=b.dataset.c;document.querySelectorAll('#idx-seg button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));drawIdx()}));
onTheme(drawIdx);
// audiences


// citation
document.getElementById('cite-text').innerHTML=`Sathiaseelan, A. (2026). <i>Space Demand Signals: Space Signals Index for India and the United States</i> [Dashboard and dataset]. Space Economy Initiative, Centre for India and Global Business, Cambridge Judge Business School, University of Cambridge. https://sarjuna.github.io/space-demand-signals/`;
document.getElementById('cite-bib').textContent=`@misc{sathiaseelan2026sds,
  author       = {Sathiaseelan, Arjuna},
  title        = {Space Demand Signals: Space Signals Index for India and the United States},
  year         = {2026},
  howpublished = {Dashboard and dataset, Space Economy Initiative, Centre for India and Global Business, Cambridge Judge Business School, University of Cambridge},
  url          = {https://sarjuna.github.io/space-demand-signals/},
  note         = {Index to ${qlab(L.us.quarter)}}
}`;
document.getElementById('foot').textContent=`Dr Arjuna Sathiaseelan · Space Economy Initiative, Centre for India and Global Business, Cambridge Judge Business School · Data pulled on ${O.pulled} · Index reported by quarter`;

/* ---------- VAR lead-lag ---------- */
const V=O.var, VM={}; V.forEach(v=>VM[v.id]=v);
const SPECS=v=>[['AIC lags',v.aic],['BIC lags',v.bic],['3 lags',v.fixed3],['no event controls',v.robust.no_dummies],['to May 2026',v.robust.to_2026_05]];
const nsig=(v,k)=>SPECS(v).filter(([,x])=>x[k]<0.05).length;
const fp=x=>x<0.001?'< 0.001':x.toFixed(3);
const verdict=(v,k)=>{const n=nsig(v,k);return n===5?['yes','Robust lead']:n>=3?['mixed','Some evidence']:n>=1?['mixed','Weak, not robust']:['no','No lead']};
const VLAB={'IN-1':['India','NewSpace attention vs listed space suppliers (share prices vs Nifty 50)'],'US-1':['United States','NewSpace attention vs NewSpace stocks (vs S&P 500)'],
 'IN-2':['India','Public space attention vs orbital launches'],'US-2':['United States','NewSpace attention vs orbital launches']};
const OTHER={'IN-1':'prices','US-1':'prices','IN-2':'launches','US-2':'launches'};
const per=v=>`${mlab(v.start)} – ${mlab(v.end)}, ${v.n} months`;
document.getElementById('var-body').innerHTML=['IN-1','US-1','IN-2','US-2'].map(id=>{const v=VM[id];
 const cell=k=>{const [t,h]=verdict(v,k);return `<td><span class="tag ${lab[t]}"><i></i>${h}</span><div>p = ${fp(v.aic[k])} in the main model (${v.aic.p} lags); significant in ${nsig(v,k)} of 5 versions</div></td>`};
 return `<tr><td>${VLAB[id][0]}<div class="dim" style="font-weight:400">${VLAB[id][1]}. ${per(v)}</div></td>${cell('a_to_b')}${cell('b_to_a')}</tr>`}).join('');
// impulse responses
let vm='IN-1',vd='b_to_a';
const segV=document.getElementById('irf-seg');
segV.innerHTML=['IN-1','US-1','IN-2','US-2'].map(id=>`<button type="button" data-m="${id}" aria-pressed="${id===vm}">${id.startsWith('IN')?'India':'US'}: ${OTHER[id]}</button>`).join('');
const unitOf=(v,d)=>d==='b_to_a'?'attention (index units)':(v.q==='attention_prices'?'cumulative excess return, %':(v.id==='US-2'?'launches, log change':'launches'));
function drawIrf(){const c=C(),v=VM[vm],src=vd==='a_to_b'?v.irf_rev:v.irf,m=src[vd],se=src[vd+'_se'],H=m.map((_,h)=>String(h));
 const lo=m.map((x,h)=>x-1.96*se[h]),hi=m.map((x,h)=>x+1.96*se[h]);
 const shock=vd==='b_to_a'?(v.q==='attention_prices'?'share price':'launch'):'attention';
 document.getElementById('irf-sub').textContent=`Cumulative response over 12 months to a one standard deviation surprise in ${shock}s (${VLAB[vm][0]}). Where the band includes zero, the effect cannot be told apart from none. The surprise is not allowed to move the other series in its own month, so the chart shows leads only.`;
 mk('c-irf',{type:'line',data:{labels:H,datasets:[
  {label:'lo',data:lo,borderWidth:0,pointRadius:0,fill:false},
  {label:'hi',data:hi,borderWidth:0,pointRadius:0,fill:'-1',backgroundColor:rgba(c.s7,.18)},
  {label:'Cumulative response',data:m,borderColor:c.s7,borderWidth:2.2,pointRadius:2,fill:false},
  {label:'zero',data:m.map(()=>0),borderColor:c.axis,borderWidth:1,pointRadius:0,fill:false}]},
  options:base(c,{plugins:{tooltip:{filter:i=>i.datasetIndex===2,callbacks:{title:t=>`Month ${t[0].label}`,label:i=>{const h=i.dataIndex;return `${i.parsed.y.toFixed(2)} (95%: ${lo[h].toFixed(2)} to ${hi[h].toFixed(2)})`}}}},
   scales:{x:{title:SDS.axisTitle(c,'months after the surprise')},y:{title:SDS.axisTitle(c,unitOf(v,vd))}}})});
 }
segV.querySelectorAll('button[data-m]').forEach(b=>b.addEventListener('click',()=>{vm=b.dataset.m;segV.querySelectorAll('button[data-m]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));drawIrf()}));
document.querySelectorAll('#irf-dir button').forEach(b=>b.addEventListener('click',()=>{vd=b.dataset.d;document.querySelectorAll('#irf-dir button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));drawIrf()}));
onTheme(drawIrf);
// reading





