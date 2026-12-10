const D=JSON.parse(document.getElementById('data').textContent);
const S=D.stats,K=D.countries;const {C,base,mk,axisTitle,onTheme}=SDS;
const by=Object.fromEntries(K.map(r=>[r.iso_num,r])),byIso=Object.fromEntries(K.map(r=>[r.iso3,r]));
const nf=v=>Number(v).toLocaleString('en-GB');
const sorted=[...K].sort((a,b)=>b.filings-a.filings);




/* ---------- findings ---------- */



/* ---------- map ---------- */
let measure='filings';
const MEAS={filings:['Filings','filings'],networks:['Networks','networks'],satellites:['Satellites in filings','satellites']};
function drawMap(){
  const c=C();const W=960,H=500;const svg=d3.select('#worldmap').attr('viewBox',`0 0 ${W} ${H}`);svg.selectAll('*').remove();
  const feats=topojson.feature(D.geo,D.geo.objects.countries).features.filter(f=>f.id!=='010');
  const proj=d3.geoNaturalEarth1().fitExtent([[4,4],[W-4,H-4]],{type:'FeatureCollection',features:feats});const path=d3.geoPath(proj);
  const vals=K.map(r=>r[measure]).filter(v=>v>0);const mx=d3.max(vals);
  const col=d3.scaleSequentialLog([1,mx],d3.interpolateYlGnBu);
  const empty=getComputedStyle(document.documentElement).getPropertyValue('--grid').trim()||'#ddd';
  const tip=document.getElementById('tip');const box=document.getElementById('mapbox');
  svg.append('path').attr('d',path({type:'Sphere'})).attr('fill','none').attr('stroke',c.axis).attr('stroke-width',.5);
  svg.append('g').selectAll('path').data(feats).join('path').attr('d',path)
    .attr('fill',f=>{const r=by[f.id];return r&&r[measure]>0?col(r[measure]):empty}).attr('stroke',c.surface).attr('stroke-width',.4)
    .on('mousemove',(e,f)=>{const r=by[f.id];const b=box.getBoundingClientRect();
      tip.innerHTML=r?`<b>${r.country}</b><br>${nf(r.filings)} filings (API ${r.A}, coordination ${r.C}, notification ${r.N})<br>${nf(r.networks)} networks · ${nf(r.satellites)} satellites in filings<br>Rank ${S.rank_filings[r.iso3]} of ${S.countries} by filings`:`<b>${f.properties.name}</b><br>No active LEO filing`;
      tip.style.display='block';const x=e.clientX-b.left+12,y=e.clientY-b.top+12;tip.style.left=Math.min(x,b.width-270)+'px';tip.style.top=y+'px';})
    .on('mouseleave',()=>{tip.style.display='none'});
  // circles sized by value (area), so small countries such as Rwanda, Tonga or Singapore stay visible
  const rad=d3.scaleSqrt([0,mx],[0,26]);
  const dots=feats.map(f=>({f,r:by[f.id]})).filter(o=>o.r&&o.r[measure]>0).map(o=>{const g=o.f.geometry;const main=g.type==='MultiPolygon'?{type:'Polygon',coordinates:g.coordinates.reduce((m,p)=>d3.geoArea({type:'Polygon',coordinates:p})>d3.geoArea({type:'Polygon',coordinates:m})?p:m)}:g;const c=d3.geoCentroid(main);const p=proj(c);return {...o,x:p[0],y:p[1],v:o.r[measure]}}).sort((a,b)=>b.v-a.v);
  svg.append('g').attr('pointer-events','none').selectAll('circle').data(dots).join('circle').attr('cx',d=>d.x).attr('cy',d=>d.y).attr('r',d=>Math.max(1.5,rad(d.v)))
    .attr('fill',c.s2).attr('fill-opacity',.55).attr('stroke',c.surface).attr('stroke-width',.8);
  // legend
  const ticks=[1,10,100,1000,10000,100000,1000000].filter(t=>t<=mx*1.01);
  document.getElementById('maplegend').innerHTML=`<div class="sub" style="margin-bottom:4px">${MEAS[measure][0]} per country. Shading: log scale (grey: none). Circles: area proportional to the value, so small countries remain visible; the largest circle is ${byIso[[...K].sort((a,b)=>b[measure]-a[measure])[0].iso3].country} (${nf(mx)}).</div><div style="display:flex;align-items:center;gap:0;max-width:520px">`+
    ticks.map((t,i)=>`<div style="flex:1;text-align:center"><div style="height:10px;background:${col(Math.min(t*3,mx))}"></div><div class="note" style="font-family:var(--f-mono)">${t>=1e6?'1m':t>=1000?(t/1000)+'k':t}${i===ticks.length-1?'+':''}</div></div>`).join('')+'</div>';
}
for(const [id,m] of [['m-f','filings'],['m-n','networks'],['m-s','satellites']])document.getElementById(id).onclick=()=>{measure=m;for(const b of ['m-f','m-n','m-s'])document.getElementById(b).setAttribute('aria-pressed',b===id);drawMap()};


/* ---------- ranking ---------- */
function drawRank(){
  const c=C();const T=sorted.slice(0,20);
  document.getElementById('lg-rank').innerHTML=[[c.s3,'Advance publication (API)'],[c.s2,'Coordination request'],[c.s1,'Notification']].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-rank',{type:'bar',data:{labels:T.map(r=>r.country),datasets:[{label:'API',data:T.map(r=>r.A),backgroundColor:c.s3},{label:'Coordination',data:T.map(r=>r.C),backgroundColor:c.s2},{label:'Notification',data:T.map(r=>r.N+r.other),backgroundColor:c.s1}]},
    options:base(c,{indexAxis:'y',scales:{x:{stacked:true,grid:{color:c.grid,display:true},title:axisTitle(c,'active LEO filings')},y:{stacked:true,grid:{display:false},ticks:{autoSkip:false,color:c.ink2}}}})});
}



/* ---------- years ---------- */
function drawYears(){
  const c=C();const Y=D.years.filter(r=>r.year>=2005);
  document.getElementById('lg-yr').innerHTML=[[c.s3,'API'],[c.s2,'Coordination'],[c.s1,'Notification']].map(([col,l])=>`<span><i class="sw dot" style="background:${col}"></i>${l}</span>`).join('');
  mk('c-yr',{type:'bar',data:{labels:Y.map(r=>r.year===2026?'2026*':String(r.year)),datasets:[{label:'API',data:Y.map(r=>r.A),backgroundColor:c.s3},{label:'Coordination',data:Y.map(r=>r.C),backgroundColor:c.s2},{label:'Notification',data:Y.map(r=>r.N+r.other),backgroundColor:c.s1}]},
    options:base(c,{scales:{x:{stacked:true},y:{stacked:true,title:axisTitle(c,'filings received')}}})});
}



/* ---------- largest ---------- */
const T=D.top.slice(0,20);const STG={A:'API',C:'Coordination',N:'Notification'};
document.getElementById('t-top').innerHTML='<div class="tablewrap"><table><thead><tr><th>Country</th><th>Network</th><th>Stage</th><th class="num">Satellites</th><th>First received</th></tr></thead><tbody>'+T.map(r=>`<tr><td>${r.country}</td><td style="font-family:var(--f-mono);font-size:12px">${r.network}${r.multiorbit==='yes'?' †':''}</td><td>${[...r.stages].map(s=>STG[s]).join(', ')}</td><td class="num">${nf(r.satellites)}</td><td>${r.first_receipt}</td></tr>`).join('')+'</tbody></table></div><p class="note">† Multiorbit or elliptical system: the satellite number covers all its orbits, not only those in low Earth orbit.</p>';



/* ---------- table ---------- */
document.querySelector('#t-all tbody').innerHTML=sorted.map((r,i)=>`<tr><td>${i+1}</td><td>${r.country}</td><td class="num">${nf(r.filings)}</td><td class="num">${r.A}</td><td class="num">${r.C}</td><td class="num">${r.N+r.other}</td><td class="num">${nf(r.networks)}</td><td class="num">${nf(r.satellites)}</td><td class="num">${nf(r.satellites_distinct)}</td><td class="num">${r.rcv_2023_26}</td></tr>`).join('');



const src=[
 ['ITU Space Explorer: Networks Explorer (public)','https://www.itu.int/go/ITUSpaceExplorer'],
 ['ITU Radiocommunication Bureau: Space Networks Regulatory Hub','https://www.itu.int/en/ITU-R/space/snl/'],
 ['Space in Africa: Rwanda has submitted ITU filing for 27 orbital shells of 327,320 satellites (14 Oct 2021)','https://spaceinafrica.com/2021/10/14/rwanda-has-submitted-itu-filing-for-27-orbital-shells-of-327320-satellites/'],
 ['Advanced Television: Wyler now involved with 400,000+ satellites (30 Jun 2023)','https://www.advanced-television.com/2023/06/30/wyler-now-involved-with-400000-satellites/'],
 ['Reuters via Engadget: SpaceX wants to launch a constellation of a million satellites (Jan 2026)','https://www.engadget.com/science/space/spacex-wants-to-launch-a-constellation-of-a-million-satellites-to-power-ai-needs-175607771.html'],
 ['Engadget: SpaceX gets FCC approval to deploy 1 million satellites for its AI orbital data center (Nov 2026)','https://www.engadget.com/2329071/spacex-gets-fcc-approval-to-deploy-1-million-satellites-for-its-ai-orbital-data-center/'],
 ['Sky & Telescope: Reflect Orbital\'s space mirrors approved for launch','https://skyandtelescope.org/astronomy-news/observers-beware-reflect-orbitals-space-mirrors-approved-for-launch/'],
 ['LightNow: Reflect Orbital seeking FCC approval for satellite mirrors (Mar 2026)','https://www.lightnowblog.com/2026/03/reflect-orbital-seeking-fcc-approval-for-satellite-mirrors/'],
 ['Gigazine: China submits ITU documents for about 200,000 satellites (13 Jan 2026)','https://gigazine.net/gsc_news/en/20260113-china-200000-satellites'],
 ['world-atlas 2.0.2 (Natural Earth 1:50m country boundaries)','https://github.com/topojson/world-atlas'],
 ['Query script (code/global/pull_itu_leo_filings.js)','code/global/pull_itu_leo_filings.js']
];
document.getElementById('src').innerHTML=src.map(([t,u])=>`<li><a href="${u}"${u.startsWith('http')?' target="_blank" rel="noopener"':''}>${t}</a></li>`).join('');

onTheme(()=>{for(const fn of [drawMap,drawRank,drawYears]){try{fn()}catch(e){console.error(fn.name,e);if(fn===drawMap)document.getElementById('maplegend').innerHTML='<p class="note">The map could not be drawn in this browser; the table below lists every country.</p>'}}});
