// Re-pull of data/raw/global/itu_leo_filings.txt. Run in a browser tab on
// https://www.itu.int/itu-r/space/apps/public/spaceexplorer/networks-explorer (the public ITU Space Explorer).
// Uses the same API calls the page makes.
// History: written 13 Nov 2026; revised the same day to select on perigee <= 2,000 km (all NGSO notices pulled).
// Revised 27 Nov 2026: builds the whole raw file in the browser (all sections) and adds a satellites_distinct column to #ADM,
// in which networks listing an identical satellite number are counted once per administration ("repeated identical filings counted once").
// Usage (browser console):  const r = await pullLeoFilings(); copy(r.raw);   then paste into data/raw/global/itu_leo_filings.txt
async function pullLeoFilings(ific = 'BR IFIC No ???? (dd.mm.yyyy)', pulled = new Date().toISOString().slice(0, 10)) {
  const API = '/itu-r/space/apps/ep/spaceexplorer/v1';
  const body = {"general":{"network":"active","adm":[],"networkOrgCode":[],"satelliteName":[],"serviceType":"all"},
    "satNetworkTypes":{"geo":false,"geoFrom":null,"geoTo":null,"nonGeo":true,"apogeeFrom":null,"apogeeTo":null,"perigeeFrom":null,"perigeeTo":null,
      "minAltitudeFrom":null,"minAltitudeTo":null,"referenceBody":null,"constelattion":false,"shortDurationMission":false},
    "frequencies":[],
    "regProcess":{"SuppressionStatus":"All","masterReg":false,"nonPlanBand":false,"bssPlanBand":false,"fssPlanBand":false,"esimPlanBand":false,
      "nonPlan":{"advancePublications":true,"coordination":true,"dueDiligence":true,"notification":true,"planNon":true,"res35":true,"res8":true,"BiuDate":false},
      "bssPlan":{"downRegion1and3":true,"feederRegion1and3":true,"overallRegion2":true,"planBssAll":true,"pendingArt4":true,"listArt4":true,"dueDiligence":true,
        "notificationArt5":true,"sofArt2aCoordination":true,"sofArt2aNotification":true,"planBss":true,"BiuDate":false},
      "fssPlan":{"planFssAll":true,"planFss":true,"pendingArt6":true,"listArt6":true,"dueDiligence":true,"notificationArt8":true,"BiuDate":false},
      "esimPlan":{"planEsimAll":true,"pending":true,"list":true,"notification":true,"BiuDate":false}},
    "publications":{"latestBrIfic":false,"brIficNumberFrom":null,"brIficNumberTo":null,"brIficDateFrom":null,"brIficDateTo":null,"specialSection":[],"specialSectionNumber":null},
    "regDates":{"brNoticeDateReceiptFrom":null,"brNoticeDateReceiptTo":null,"networkProtectionDateFrom":null,"networkProtectionDateTo":null,"useDateFrom":null,"useDateTo":null,"useLimitDateFrom":null,"useLimitDateTo":null},
    "orderBy":"","skip":0,"take":1000};
  const post = b => fetch(API + '/queries', {method:'POST', headers:{'Content-Type':'application/json','Cache-Control':'no-cache'}, body:JSON.stringify(b)}).then(r => r.json());
  const L = [];
  for (let s = 0; ; s += 1000) { const j = await post({...body, skip:s}); L.push(...j.table); if (L.length >= j.total || !j.table.length) break; }
  const OI = {}; const q = [...L];
  await Promise.all(Array.from({length:8}, async () => { while (q.length) { const x = q.shift(); let c = {};
    for (let t = 0; t < 3; t++) { try { const j = await fetch(`${API}/dashboard/space-stations/nonGeo/orbitalInfo/non-plans/${encodeURIComponent(x.sat_name)}/${x.ntc_id}/orbitalInfo`).then(r => r.json()); c = (j.orbitalInfo && j.orbitalInfo.smallCard) || {}; break; } catch (e) {} }
    OI[x.ntc_id] = [c.perig_km ?? null, c.apog_km ?? null, c.nbr_sat ?? null, c.nbr_sat_notified ?? null, c.config_nbr_sat_min ?? null, c.config_nbr_sat_max ?? null, c.f_constell ?? null, c.ref_body ?? null]; } }));
  L.sort((a, b) => a.ntc_id - b.ntc_id);
  const tsv = L.map(n => [n.ntc_id, n.adm, n.ntwk_org || '', n.sat_name, n.ntf_rsn, n.prov, n.d_rcv, ...OI[n.ntc_id].map(v => v == null ? '' : v)].join('|')).join('\n');
  const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tsv)))).map(b => b.toString(16).padStart(2, '0')).join('');

  // Selection: reference body Earth, apogee >= 100 km and perigee <= 2,000 km (at least one orbit reaching LEO); multi-orbit if apogee > 2,000 km
  const keep = L.filter(n => { const o = OI[n.ntc_id]; return o[7] === 'T' && o[1] != null && o[1] >= 100 && o[0] != null && o[0] <= 2000; });
  const nsat = n => { const o = OI[n.ntc_id]; return o[2] ?? o[5] ?? o[3] ?? 0; };
  const multi = n => OI[n.ntc_id][1] > 2000;
  const iso = d => d ? d.split('.').reverse().join('-') : '';
  const typ = n => ['A', 'C', 'N'].includes(n.ntf_rsn) ? n.ntf_rsn : 'other';

  // networks = distinct (adm, name); satellites = largest number in any notice of the network
  const NET = {};
  for (const n of keep) { const k = n.adm + '|' + n.sat_name; const r = NET[k] ??= {adm: n.adm, name: n.sat_name, org: n.ntwk_org || '', sats: 0, stages: new Set(), first: '9999', multi: false};
    r.sats = Math.max(r.sats, nsat(n)); r.stages.add(typ(n) === 'other' ? 'O' : typ(n)); const d = iso(n.d_rcv); if (d && d < r.first) r.first = d; if (multi(n)) r.multi = true; if (!r.org && n.ntwk_org) r.org = n.ntwk_org; }
  const nets = Object.values(NET);
  const A = {};
  for (const n of keep) { const a = A[n.adm] ??= {name: n.notifying_adm_tooltip || n.adm, filings: 0, A: 0, C: 0, N: 0, other: 0, org: 0, b1: 0, b2: 0, b3: 0, b4: 0, mf: 0};
    a.filings++; a[typ(n)]++; if (n.ntwk_org) a.org++; if (multi(n)) a.mf++;
    const y = +(n.d_rcv || '').slice(-4); if (y <= 2015) a.b1++; else if (y <= 2019) a.b2++; else if (y <= 2022) a.b3++; else a.b4++; }
  for (const r of nets) { const a = A[r.adm]; a.networks = (a.networks || 0) + 1; a.sats = (a.sats || 0) + r.sats;
    a.g100 = (a.g100 || 0) + (r.sats >= 100); a.g1000 = (a.g1000 || 0) + (r.sats >= 1000); a.ms = (a.ms || 0) + (r.multi ? r.sats : 0);
    (a.vals ??= new Set()).add(r.sats); }
  for (const a of Object.values(A)) a.distinct = [...a.vals].reduce((s, x) => s + x, 0);
  const Y = {}; for (const n of keep) { const y = +(n.d_rcv || '').slice(-4); const r = Y[y] ??= {A: 0, C: 0, N: 0, other: 0}; r[typ(n)]++; }

  const out = [];
  out.push(`# ITU Space Explorer (Space Networks System database), public API used by the Networks Explorer page (code/global/pull_itu_leo_filings.js).`);
  out.push(`# Database up to ${ific}. Pulled in-browser ${pulled}.`);
  out.push(`# All ${L.length} active non-geostationary space station notices pulled; kept: reference body Earth, apogee >= 100 km and perigee <= 2,000 km: ${keep.length} notices, of which ${keep.filter(multi).length} multi-orbit (apogee above 2,000 km).`);
  out.push(`# SHA-256 of the full ${L.length}-row per-notice extract (ntc_id|adm|org|name|notice type|provision|receipt date|perigee|apogee|nbr_sat|nbr_sat_notified|config_min|config_max|constellation|ref body):`);
  out.push(`#   ${sha}`);
  out.push(`# Definitions: filing = one notice; network = distinct (adm, satellite network name); satellites = largest satellite number in any notice of the network`);
  out.push(`#   (nbr_sat, else configured maximum, else notified), summed per adm: an upper bound. satellites_distinct = the same sum with networks that list an`);
  out.push(`#   identical satellite number counted once ("repeated identical filings counted once"), a rough lower-overlap measure applied to every adm alike.`);
  out.push(`#ADM adm|name|filings|A|C|N|other|org_filings|rcv<=2015|2016-19|2020-22|2023-26|networks|satellites|networks>=100|networks>=1000|multiorbit_filings|satellites_in_multiorbit_networks|satellites_distinct`);
  for (const [k, a] of Object.entries(A).sort((x, y) => y[1].filings - x[1].filings || x[0].localeCompare(y[0])))
    out.push([k, a.name, a.filings, a.A, a.C, a.N, a.other, a.org, a.b1, a.b2, a.b3, a.b4, a.networks, a.sats, a.g100, a.g1000, a.mf, a.ms, a.distinct].join('|'));
  out.push('#YEAR year|A|C|N|other');
  for (const y of Object.keys(Y).sort()) out.push([y, Y[y].A, Y[y].C, Y[y].N, Y[y].other].join('|'));
  out.push('#TOP adm|network|org|stages|max_satellites|first_receipt|multiorbit');
  for (const r of [...nets].sort((x, y) => y.sats - x.sats || x.adm.localeCompare(y.adm) || x.name.localeCompare(y.name)).slice(0, 40))
    out.push([r.adm, r.name, r.org, [...r.stages].sort().join(''), r.sats, r.first, r.multi ? 'yes' : 'no'].join('|'));
  out.push('#RWANDA all Rwanda networks in the selection: network|max_satellites');
  for (const r of nets.filter(r => r.adm === 'RRW').sort((x, y) => y.sats - x.sats || x.name.localeCompare(y.name))) out.push(r.name + '|' + r.sats);
  const T = Object.values(A);
  out.push(`#TOTALS filings ${keep.length} multiorbit ${keep.filter(multi).length} networks ${nets.length} satellites ${T.reduce((s, a) => s + a.sats, 0)} satellites_distinct ${T.reduce((s, a) => s + a.distinct, 0)} adms ${T.length} notices_all ${L.length}`);
  return {notices: L.length, kept: keep.length, sha, raw: out.join('\n') + '\n'};
}
