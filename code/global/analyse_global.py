"""Global LEO satellite filings at the ITU: aggregates by notifying administration, mapped to countries.
Reads data/raw/global/itu_leo_filings.txt and code/global/itu_iso.json; writes data/derived/global/global.json and data/csv/global/*.csv."""
import json, sys
from pathlib import Path
import pandas as pd
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from paths import *

RAW = ROOT / "data/raw/global/itu_leo_filings.txt"
DER = ROOT / "data/derived/global"; DER.mkdir(parents=True, exist_ok=True)
OUT = CSV / "global"; OUT.mkdir(parents=True, exist_ok=True)
ISO = json.load(open(ROOT / "code/global/itu_iso.json"))
SHORT = {"KOR": "South Korea", "IRN": "Iran", "RUS": "Russia", "VNM": "Vietnam", "TZA": "Tanzania", "MDA": "Moldova", "VEN": "Venezuela",
         "GBR": "United Kingdom", "CZE": "Czechia", "TUR": "Türkiye", "USA": "United States", "NLD": "Netherlands"}

sect, rows = None, {"ADM": [], "YEAR": [], "TOP": [], "RWANDA": []}
for l in open(RAW, encoding="utf-8"):
    l = l.rstrip("\n")
    if l.startswith("#ADM"): sect = "ADM"; continue
    if l.startswith("#YEAR"): sect = "YEAR"; continue
    if l.startswith("#TOP"): sect = "TOP"; continue
    if l.startswith("#RWANDA"): sect = "RWANDA"; continue
    if l.startswith("#TOTALS"): totals = l; continue
    if l.startswith("#") or not l.strip(): continue
    rows[sect].append(l.split("|"))
A = pd.DataFrame(rows["ADM"], columns="adm itu_name filings A C N other org_filings rcv_le2015 rcv_2016_19 rcv_2020_22 rcv_2023_26 networks satellites nets_ge100 nets_ge1000 multi_filings multi_satellites satellites_distinct".split())
for c in A.columns[2:]: A[c] = A[c].astype(int)
A["iso3"] = A.adm.map(lambda a: ISO[a][0]); A["iso_num"] = A.adm.map(lambda a: ISO[a][1])
A["country"] = A.apply(lambda r: SHORT.get(r.iso3, ISO[r.adm][2]), axis=1)
Y = pd.DataFrame(rows["YEAR"], columns=["year", "A", "C", "N", "other"]).astype(int)
T = pd.DataFrame(rows["TOP"], columns=["adm", "network", "org", "stages", "satellites", "first_receipt", "multiorbit"]); T["satellites"] = T.satellites.astype(int)
T["country"] = T.adm.map(lambda a: SHORT.get(ISO[a][0], ISO[a][2]))

tot_f, tot_s, tot_n = int(A.filings.sum()), int(A.satellites.sum()), int(A.networks.sum())
tot_d = int(A.satellites_distinct.sum())
assert (tot_f, tot_n, tot_s, tot_d) == (3156, 2416, 2868681, 1846454), (tot_f, tot_n, tot_s, tot_d)
assert (A.satellites_distinct <= A.satellites).all()
assert int(A.multi_filings.sum()) == 114
assert int(Y[["A", "C", "N", "other"]].sum().sum()) == tot_f
As = A.sort_values("filings", ascending=False)
share = lambda col, k: round(100 * As.sort_values(col, ascending=False)[col].head(k).sum() / A[col].sum(), 1)
hhi = lambda col: round(float(((A[col] / A[col].sum()) ** 2).sum()), 3)
recent = int(A.rcv_2023_26.sum())
S = dict(filings=tot_f, networks=tot_n, satellites=tot_s, satellites_distinct=tot_d, countries=len(A),
         top2_filings_share=share("filings", 2), top5_filings_share=share("filings", 5), hhi_filings=hhi("filings"),
         top3_sat_share=share("satellites", 3), hhi_sats=hhi("satellites"),
         recent_share=round(100 * recent / tot_f, 1), recent=recent,
         stage=dict(A=int(A.A.sum()), C=int(A.C.sum()), N=int(A.N.sum()), other=int(A.other.sum())),
         one_filing=int((A.filings == 1).sum()), ten_plus=int((A.filings >= 10).sum()),
         nets_ge1000=int(A.nets_ge1000.sum()), nets_ge100=int(A.nets_ge100.sum()), multi_filings=int(A.multi_filings.sum()), multi_satellites=int(A.multi_satellites.sum()),
         y2017=int(Y[Y.year == 2017][["A", "C", "N", "other"]].sum(axis=1).iloc[0]), y2025=int(Y[Y.year == 2025][["A", "C", "N", "other"]].sum(axis=1).iloc[0]))
# Rwanda: cautious count. Networks that look like versions of the same constellation (same name stem, or the same satellite
# number and similar orbits) are counted once at their largest filing; the seven numbered shells INGAGI-1 ... INZOVU-7
# (apogees rising from 563 to 641 km) are treated as layers of one system and added. This grouping is a judgement, not ITU data.
rw = {r[0]: int(r[1]) for r in rows["RWANDA"]}
assert all(rw[r[1]] == int(r[4]) for r in rows["TOP"] if r[0] == "RRW")
assert sum(rw.values()) == int(A.loc[A.adm == "RRW", "satellites"].iloc[0]) and len(rw) == int(A.loc[A.adm == "RRW", "networks"].iloc[0])
FAM = {"CINNAMON": ["CINNAMON-937", "CINNAMON-217"], "GUHUZA/ANTON": ["GUHUZA-1", "GUHUZA-2", "GUHUZA-1A", "ANTON-1N0"],
       "UMUTEKANO": ["UMUTEKANO", "UMUTEKANO-2", "UMUTEKANO-3", "UMUTEKANO API-1"], "SKY-G": ["SKY-G1", "SKY-G2", "SKY-G3"], "MARVEL-X": ["MARVEL-X", "MARVEL-X TTC"]}
SHELLS = ["INGAGI-1", "IMBOGO-2", "UMUSAMBI-3", "AGACA-4", "INTARE-5", "INGWE-6", "INZOVU-7"]
assert sorted(sum(FAM.values(), []) + SHELLS) == sorted(rw)
fam = {k: max(rw[n] for n in v) for k, v in FAM.items()}; fam["Seven shells"] = sum(rw[n] for n in SHELLS)
S["rwanda"] = dict(upper=sum(rw.values()), cautious=sum(fam.values()), families=fam, networks=len(rw), distinct=sum(set(rw.values())), largest=max(rw.values()))
assert S["rwanda"]["distinct"] == int(A.loc[A.adm == "RRW", "satellites_distinct"].iloc[0])
# rank by each measure (1 = most satellites)
S["rank_sats"] = {r.iso3: int((A.satellites > r.satellites).sum()) + 1 for r in A.itertuples()}
S["rank_sats_distinct"] = {r.iso3: int((A.satellites_distinct > r.satellites_distinct).sum()) + 1 for r in A.itertuples()}

# countries with the largest satellite totals relative to their filings ("paper" constellations)
A["sats_per_network"] = (A.satellites / A.networks).round(1)
S["rank_filings"] = {r.iso3: int((A.filings > r.filings).sum()) + 1 for r in A.itertuples()}   # ties share a rank
S["tied_filings"] = {r.iso3: int((A.filings == r.filings).sum()) for r in A.itertuples()}

geo = json.load(open(ROOT / "data/geo/world-atlas-2.0.2-countries-50m.json"))
out = dict(stats=S, countries=A.drop(columns=["itu_name"]).to_dict(orient="records"), years=Y.to_dict(orient="records"),
           top=T.to_dict(orient="records"), geo=geo, pulled="9 Dec 2026", ific="BR IFIC No 3086 (08.12.2026)")
json.dump(out, open(DER / "global.json", "w"), separators=(",", ":"), ensure_ascii=False)
A[["adm", "itu_name", "iso3", "country", "filings", "A", "C", "N", "other", "org_filings", "rcv_le2015", "rcv_2016_19", "rcv_2020_22", "rcv_2023_26",
   "networks", "satellites", "satellites_distinct", "nets_ge100", "nets_ge1000", "multi_filings", "multi_satellites"]].rename(columns={"A": "filings_api", "C": "filings_coordination", "N": "filings_notification", "other": "filings_other"}) \
    .to_csv(OUT / "global_leo_filings_by_country.csv", index=False)
Y.rename(columns={"A": "api", "C": "coordination", "N": "notification"}).to_csv(OUT / "global_leo_filings_by_year.csv", index=False)
T.to_csv(OUT / "global_largest_leo_filings.csv", index=False)
fam_of = {n: k for k, v in FAM.items() for n in v}; fam_of.update({n: "Seven shells" for n in SHELLS})
pd.DataFrame([dict(network=n, satellites=v, family_for_cautious_count=fam_of[n]) for n, v in sorted(rw.items(), key=lambda x: -x[1])]).to_csv(OUT / "global_rwanda_networks.csv", index=False)
# Figure 1 of the Nature Comment ("Who files for orbit"): top ten administrations by satellites as listed, plus the rest
F = A.sort_values("satellites", ascending=False)
top10 = F.head(10)
rest = F.iloc[10:]
fig = pd.DataFrame([dict(adm=r.adm, administration=r.country, filings=r.filings, networks=r.networks, satellites_listed=r.satellites,
                         satellites_identical_filings_counted_once=r.satellites_distinct) for r in top10.itertuples()]
                   + [dict(adm="", administration=f"All other administrations ({len(rest)})", filings=int(rest.filings.sum()), networks=int(rest.networks.sum()),
                           satellites_listed=int(rest.satellites.sum()), satellites_identical_filings_counted_once=int(rest.satellites_distinct.sum())),
                      dict(adm="", administration=f"TOTAL ({len(A)} administrations)", filings=tot_f, networks=tot_n, satellites_listed=tot_s,
                           satellites_identical_filings_counted_once=tot_d)])
fig.to_csv(OUT / "global_who_files_for_orbit_figure.csv", index=False)

# Per-notice extract: every active non-geostationary notice, as pulled
N = pd.read_csv(ROOT / "data/raw/global/itu_ngso_notices_BRIFIC3086.txt", sep="|", comment="#", header=None, dtype=str, keep_default_na=False,
                names=["ntc_id", "adm", "org", "network", "notice_type", "provision", "receipt_date", "perigee_km", "apogee_km", "nbr_sat",
                       "nbr_sat_notified", "config_nbr_sat_min", "config_nbr_sat_max", "constellation", "ref_body"])
assert len(N) == 3756
N.to_csv(OUT / "global_active_ngso_notices.csv", index=False)
print(json.dumps(S, indent=1)[:2500])
