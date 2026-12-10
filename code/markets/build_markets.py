"""Rebuild every market file from the daily Yahoo prices in data/raw/shared/yahoo_daily_prices.txt.

Writes data/raw/us/markets_us.txt, data/raw/quantum/markets_quantum.txt,
data/raw/quantum/event_study_quantum.txt, data/raw/india/event_study_india.txt,
data/raw/india/markets_monthly_india.txt (appends months) and
data/csv/india/india_events_market_model.csv.

Event lists and hand-written notes are read from the existing files, so only the numbers are recomputed.
Usage: python3 build_markets.py [last_month]   (default 2026-11)
"""
import sys, re
from pathlib import Path
import numpy as np, pandas as pd
sys.path.insert(0, str(Path(__file__).parent))
import prices as P

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "raw"
LAST = pd.Period(sys.argv[1] if len(sys.argv) > 1 else "2026-11", "M")
END = LAST.end_time.normalize()
S = {k: v[v.index <= END] for k, v in P.load(RAW / "shared" / "yahoo_daily_prices.txt").items()}

US_ENTRY = {"SPCE": "2019-10-28", "ASTS": "2021-04-07", "SPIR": "2021-08-17", "RKLB": "2021-08-25", "RDW": "2021-09-03",
            "BKSY": "2021-09-10", "PL": "2021-12-08", "LUNR": "2023-02-14", "VOYG": "2025-06-11", "FLY": "2025-08-07"}
Q_ENTRY = {"IONQ": "2021-10-01", "RGTI": "2022-03-02", "QBTS": "2022-08-08"}
QUBT_FROM = "2022-01-03"
IN_MEM = ["MTARTECH.NS", "PARAS.NS", "ASTRAMICRO.NS", "CENTUM.NS", "APOLLO.NS", "DATAPATTNS.NS", "AZAD.NS"]
IN_FIVE = ["MTARTECH.NS", "PARAS.NS", "ASTRAMICRO.NS", "CENTUM.NS", "DATAPATTNS.NS"]

def calendar(bench):
    r = P.logret(S[bench])
    return r.index[r.index >= pd.Timestamp("2019-01-02")], r

def ma_stats(ar, cal, t0):
    """Market-adjusted CARs (pct): ar is a daily series on cal."""
    i = cal.get_indexer([t0])[0]; a = ar.values * 100
    sd = np.nanstd(a[i - 120:i - 10], ddof=1)
    c01, c05, pre = np.nansum(a[i:i + 2]), np.nansum(a[i:i + 6]), np.nansum(a[i - 5:i])
    return c01, c01 / (sd * np.sqrt(2)), c05, c05 / (sd * np.sqrt(6)), pre, sd

def mm_ar(y, x, cal, t0):
    """Market model on [-120,-11]; returns abnormal returns (pct), sigma, beta, index of t0."""
    i = cal.get_indexer([t0])[0]; y = y.values * 100; x = x.values * 100
    ey, ex = y[i - 120:i - 10], x[i - 120:i - 10]; ok = ~np.isnan(ey) & ~np.isnan(ex)
    beta, alpha = np.polyfit(ex[ok], ey[ok], 1)
    res = ey[ok] - (alpha + beta * ex[ok])
    return y - (alpha + beta * x), np.sqrt((res ** 2).sum() / (ok.sum() - 2)), beta, i

def car(ar, sig, i, a, b):
    c = np.nansum(ar[i + a:i + b]); return c, c / (sig * np.sqrt(b - a))

def mm_stats(y, x, cal, t0):
    """Market-model CARs (pct) in the same order as ma_stats: CAR[0,1], t, CAR[0,5], t, CAR[-5,-1], sigma."""
    ar, sig, beta, i = mm_ar(y, x, cal, t0)
    return (*car(ar, sig, i, 0, 2), *car(ar, sig, i, 0, 6), car(ar, sig, i, -5, 0)[0], sig)

f2 = lambda v: f"{v:.2f}"
f3 = lambda v: f"{v:.3f}"
def js2(v):
    """2-dp number written the way the original browser export wrote it (no trailing zeros)."""
    s = f"{round(v, 2):.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s
f5 = lambda v: "NA" if pd.isna(v) else f"{v:.5f}"

def months(series_by_day, cal, start=None):
    m = cal.to_period("M")
    return series_by_day.groupby(m).sum(min_count=1)

def first_t0(cal, d):
    return cal[cal >= pd.Timestamp(d)][0]

# ---------------- US ----------------
cal, sp_all = calendar("^GSPC"); sp = sp_all.reindex(cal)
ufo = P.logret(S["UFO"]).reindex(cal)
b, n, _ = P.basket(S, list(US_ENTRY), cal, US_ENTRY)
spcx = P.logret(S["SPCX"]).reindex(cal)
m = cal.to_period("M")
M = pd.DataFrame({"n": n.groupby(m).max(), "b": b.groupby(m).sum(min_count=1), "sp": sp.groupby(m).sum(),
                  "u": ufo.groupby(m).sum(min_count=1), "x": spcx.groupby(m).sum(min_count=1)})
M = M[(M.n > 0) & (M.index <= LAST)]
sx = S["SPCX"]
src = (RAW / "us" / "markets_us.txt").read_text().split("\n")
out, sec = [], None
for l in src:
    if l.startswith("# Yahoo Finance chart API"):
        out.append(f"# Yahoo Finance chart API (query1.finance.yahoo.com v8), daily adjusted close, 2019-01-02..{cal[-1].date()} (prices in data/raw/shared/yahoo_daily_prices.txt; computed by code/markets/build_markets.py).")
        continue
    if l.startswith("# MONTHLY"):
        out.append(l); out += [f"{p} {int(r.n)} {f5(r.b)} {f5(r.sp)} {f5(r.u)} {f5(r.x)}" for p, r in M.iterrows()]; sec = "skipmonthly"; continue
    if sec == "skipmonthly" and re.match(r"^\d{4}-\d{2} ", l):
        continue
    if l.startswith("# NB spcx"):
        sec = None
        out.append(f"# NB spcx 2026-06 covers 12-30 Jun only (from first close {sx.iloc[0]:.2f}). SPCX first close {sx.iloc[0]:.2f} on {sx.index[0].date()}; "
                   f"last {sx.iloc[-1]:.2f} on {sx.index[-1].date()}; max {sx.max():.2f}; min {sx.min():.2f}.")
        continue
    if re.match(r"^\d{4}-\d{2}-\d{2}\|", l) and l.count("|") > 15:
        e = l.split("|"); excl = [] if e[2] == "-" else e[2].split(",")
        t0 = first_t0(cal, e[0]); bb, nn, _ = P.basket(S, list(US_ENTRY), cal, US_ENTRY, excl)
        rb, ru = mm_stats(bb, sp, cal, t0), mm_stats(ufo, sp, cal, t0)
        out.append("|".join([e[0], e[1], e[2], str(t0.date()), str(int(nn[t0]))] + [f2(v) for v in rb[:5]] + [f3(rb[5])]
                            + [str(t0.date()), str(int(nn[t0]))] + [f2(v) for v in ru[:5]] + [f3(ru[5])]))
        continue
    mm_ = re.match(r"^# (\S+) (\d{4}-\d{2}-\d{2})$", l)
    if mm_ and sec in (None, "daily"):
        sec = "daily"; out.append(l); t0 = pd.Timestamp(mm_.group(2)); i = cal.get_indexer([t0])[0]
        for k in range(-10, 11):
            d = cal[i + k]; out.append(f"{k} {d.date()} {(b[d] - sp[d]) * 100:.3f} {int(n[d])}")
        continue
    if sec == "daily" and re.match(r"^-?\d+ \d{4}-\d{2}-\d{2} ", l):
        continue
    out.append(l)
(RAW / "us" / "markets_us.txt").write_text("\n".join(out))


# US market model table (all members; the IM-1 label also reports the basket without LUNR)
mmu = ROOT / "data" / "csv" / "us" / "us_events_market_model.csv"
pub = pd.read_csv(mmu, comment="#")
rows = []
for _, r in pub.iterrows():
    t0 = pd.Timestamp(r.t0); bb, nn, _ = P.basket(S, list(US_ENTRY), cal, US_ENTRY)
    ar, sig, beta, i = mm_ar(bb, sp, cal, t0)
    ma = (bb - sp).values * 100; sdma = np.nanstd(ma[i - 120:i - 10], ddof=1)
    loo = []
    for x in US_ENTRY:
        lb, ln, _ = P.basket(S, list(US_ENTRY), cal, US_ENTRY, [x])
        if ln[t0] == nn[t0] or ln[t0] == 0:
            continue
        la, ls, _, _ = mm_ar(lb, sp, cal, t0); loo.append(car(la, ls, i, 0, 2)[0])
    au, su, _, _ = mm_ar(ufo, sp, cal, t0)
    label = r.label
    if label.startswith("IM-1"):
        xb, _, _ = P.basket(S, list(US_ENTRY), cal, US_ENTRY, ["LUNR"]); xa, xs, _, _ = mm_ar(xb, sp, cal, t0)
        label = f"IM-1 landing (excl LUNR w01_mm {car(xa, xs, i, 0, 2)[0]:.3f})"
    w01, w05, pre = car(ar, sig, i, 0, 2), car(ar, sig, i, 0, 6), car(ar, sig, i, -5, 0)
    u01, u05 = car(au, su, i, 0, 2), car(au, su, i, 0, 6)
    rows.append([label, r.t0, int(nn[t0]), round(np.nansum(ma[i:i + 2]), 3), round(np.nansum(ma[i:i + 2]) / (sdma * np.sqrt(2)), 2),
                 round(w01[0], 3), round(w01[1], 2), round(w05[0], 3), round(w05[1], 2), round(pre[0], 3), round(pre[1], 2), round(beta, 2),
                 round(min(loo), 3) if loo else "", round(max(loo), 3) if loo else "", round(u01[0], 3), round(u01[1], 2), round(u05[0], 3), round(u05[1], 2)])
hdr = ["# Estimated by code/markets/build_markets.py from Yahoo Finance daily adjclose (data/raw/shared/yahoo_daily_prices.txt); benchmark ^GSPC; all basket members.",
       "# ma = market adjusted; mm = market model on [-120,-11]; CARs in %; loo = leave one firm out range of basket w01_mm"]
with open(mmu, "w") as fh:
    fh.write("\n".join(hdr) + "\n")
    jsn = lambda v: v if isinstance(v, str) else (str(v) if isinstance(v, int) else (f"{v:.3f}".rstrip("0").rstrip(".") or "0"))
    pd.DataFrame([[jsn(v) for v in r] for r in rows], columns=pub.columns).to_csv(fh, index=False)

# ---------------- Quantum ----------------
qb, qn, _ = P.basket(S, list(Q_ENTRY), cal, Q_ENTRY)
qb4, _, _ = P.basket(S, list(Q_ENTRY) + ["QUBT"], cal, {**Q_ENTRY, "QUBT": (pd.Timestamp(QUBT_FROM) - pd.Timedelta(days=1)).strftime("%Y-%m-%d")})
qtum = P.logret(S["QTUM"]).reindex(cal)
QM = pd.DataFrame({"n": qn.groupby(m).max(), "b": qb.groupby(m).sum(min_count=1), "b4": qb4.groupby(m).sum(min_count=1),
                   "sp": sp.groupby(m).sum(), "q": qtum.groupby(m).sum(min_count=1)})
QM = QM[(QM.n > 0) & (QM.index <= LAST)]
src = (RAW / "quantum" / "markets_quantum.txt").read_text().split("\n")
out = []
for l in src:
    if l.startswith("# Yahoo Finance chart API"):
        out.append(f"# Yahoo Finance chart API (query1.finance.yahoo.com v8), daily adjusted close, 2019-01-02..{cal[-1].date()} (prices in data/raw/shared/yahoo_daily_prices.txt; computed by code/markets/build_markets.py)."); continue
    if l.startswith("# Payload SHA-256"):
        continue
    if re.match(r"^\d{4}-\d{2} ", l):
        continue
    out.append(l)
    if l.startswith("# MONTHLY"):
        out += [f"{p} {int(r.n)} {f5(r.b)} {f5(r.b4)} {f5(r.sp)} {f5(r.q)}" for p, r in QM.iterrows()]
(RAW / "quantum" / "markets_quantum.txt").write_text("\n".join(out))

def firm(t, start):
    r = P.logret(S[t]).reindex(cal); r[r.index <= pd.Timestamp(start)] = np.nan; return r

src = (RAW / "quantum" / "event_study_quantum.txt").read_text().split("\n")
out = []
for l in src:
    if l.startswith("#") or not l.strip():
        out.append(l); continue
    e = l.split("|"); t0 = pd.Timestamp(e[1])
    ar, sig, beta, i = mm_ar(qb, sp, cal, t0)
    ma = (qb - sp).values * 100; sdma = np.nanstd(ma[i - 120:i - 10], ddof=1)
    a01 = (np.nansum(ma[i:i + 2]), np.nansum(ma[i:i + 2]) / (sdma * np.sqrt(2)))
    arq, sq, _, _ = mm_ar(qtum, sp, cal, t0)
    loo = []
    for x in Q_ENTRY:
        lb, _, _ = P.basket(S, list(Q_ENTRY), cal, Q_ENTRY, [x]); la, ls, _, _ = mm_ar(lb, sp, cal, t0); loo.append(car(la, ls, i, 0, 2)[0])
    fr = []
    for x, st in list(Q_ENTRY.items()) + [("QUBT", (pd.Timestamp(QUBT_FROM) - pd.Timedelta(days=1)).strftime("%Y-%m-%d"))]:
        fa, fs, _, _ = mm_ar(firm(x, st), sp, cal, t0); fr += list(car(fa, fs, i, 0, 2))
    vals = [beta, *car(ar, sig, i, -5, 0), *car(ar, sig, i, 0, 2), *car(ar, sig, i, 0, 6), *a01, *car(ar, sig, i, 0, 1),
            *car(arq, sq, i, 0, 2), *car(arq, sq, i, 0, 6), *loo, *fr]
    out.append("|".join(e[:3] + [js2(v) for v in vals]))
(RAW / "quantum" / "event_study_quantum.txt").write_text("\n".join(out))

# ---------------- India ----------------
ical, nif_all = calendar("^NSEI"); nif = nif_all.reindex(ical)
ib, inn, _ = P.basket(S, IN_MEM, ical)
i5, i5n, _ = P.basket(S, IN_FIVE, ical)
src = (RAW / "india" / "event_study_india.txt").read_text().split("\n")
out, sec = [], None
for l in src:
    if l.startswith("# Event study, computed"):
        out.append(f"# Event study from Yahoo Finance daily adjclose (data/raw/shared/yahoo_daily_prices.txt, NSE sessions 2019-01-02..{ical[-1].date()}); computed by code/markets/build_markets.py.")
        continue
    if l.startswith("# Robustness (computed"):
        out.append("# Robustness: basket restricted to five space-exposed firms (MTARTECH, PARAS, ASTRAMICRO, CENTUM, DATAPATTNS)"); continue
    if l.startswith("# Daily AR (pct) around Chandrayaan-3"):
        sec = "daily"; out.append(l); i = ical.get_indexer([pd.Timestamp("2023-08-23")])[0]
        out += [f"{k} {ical[i + k].date()} {(ib - nif)[ical[i + k]] * 100:.3f}" for k in range(-10, 11)]; continue
    if sec == "daily" and re.match(r"^-?\d+ \d{4}", l):
        continue
    m1 = re.match(r"^(\d{4}-\d{2}-\d{2})\|(\d{4}-\d{2}-\d{2})\|\d+\|", l)
    if m1:
        t0 = first_t0(ical, m1.group(2)); r = mm_stats(ib, nif, ical, t0); e = l.split("|")
        out.append("|".join([e[0], str(t0.date()), str(int(inn[t0]))] + [f2(v) for v in r[:5]] + [f3(r[5]), e[-1]])); continue
    m2 = re.match(r"^(\d{4}-\d{2}-\d{2})\|[-\d.]+\(", l)
    if m2:
        t0 = first_t0(ical, m2.group(1)); r = ma_stats(i5 - nif, ical, t0)
        out.append(f"{m2.group(1)}|{r[0]:.2f}({r[1]:.2f})|{r[2]:.2f}({r[3]:.2f})"); continue
    out.append(l)
(RAW / "india" / "event_study_india.txt").write_text("\n".join(out))

# market model table
mmf = ROOT / "data" / "csv" / "india" / "india_events_market_model.csv"
pub = pd.read_csv(mmf, comment="#")
rows = []
for _, r in pub.iterrows():
    t0 = pd.Timestamp(r.t0); ar, sig, beta, i = mm_ar(ib, nif, ical, t0)
    ma = (ib - nif).values * 100; sdma = np.nanstd(ma[i - 120:i - 10], ddof=1)
    loo = []
    for x in IN_MEM:
        lb, ln, _ = P.basket(S, IN_MEM, ical, None, [x])
        if ln[t0] == inn[t0]:
            continue
        la, ls, _, _ = mm_ar(lb, nif, ical, t0); loo.append(car(la, ls, i, 0, 2)[0])
    w01, w05, pre = car(ar, sig, i, 0, 2), car(ar, sig, i, 0, 6), car(ar, sig, i, -5, 0)
    rows.append([r.label, r.t0, int(inn[t0]), round(np.nansum(ma[i:i + 2]), 3), round(np.nansum(ma[i:i + 2]) / (sdma * np.sqrt(2)), 2),
                 round(w01[0], 3), round(w01[1], 2), round(w05[0], 3), round(w05[1], 2), round(pre[0], 3), round(pre[1], 2), round(beta, 2),
                 round(min(loo), 3), round(max(loo), 3)])
hdr = [l for l in mmf.read_text().split("\n") if l.startswith("#")]
hdr[0] = f"# Estimated by code/markets/build_markets.py from Yahoo Finance daily adjclose (data/raw/shared/yahoo_daily_prices.txt), NSE sessions 2019-01-02..{ical[-1].date()}"
with open(mmf, "w") as fh:
    fh.write("\n".join(hdr) + "\n")
    jsn = lambda v: v if isinstance(v, str) else (str(v) if isinstance(v, int) else (f"{v:.3f}".rstrip("0").rstrip(".") or "0"))
    pd.DataFrame([[jsn(v) for v in r] for r in rows], columns=pub.columns).to_csv(fh, index=False)

# monthly India: month end adjusted closes on NSE sessions; Yahoo style label = actual month - 1
nd = S["^NSEI"].index
me = lambda s: (lambda z: z.groupby(z.index.to_period("M")).last())(s.reindex(nd).dropna())
R = pd.DataFrame({t: np.log(me(S[t])).diff() for t in IN_MEM}); NI = np.log(me(S["^NSEI"])).diff()
src = (RAW / "india" / "markets_monthly_india.txt").read_text().split("\n")
keep = [l for l in src if re.match(r"^\d{6} ", l)]
lab = lambda p: (p - 1).strftime("%Y%m")
have = {}
for l in keep:
    have[l.split()[0]] = l
first_new = pd.Period("2026-11", "M")   # rows up to Oct 2026 are the published monthly-bar values
for p in pd.period_range(first_new, LAST, freq="M"):
    have[lab(p)] = f"{lab(p)} {int(R.loc[p].notna().sum())} {R.loc[p].mean():.5f} {NI.loc[p]:.5f}"
hdr = [l for l in src if l.startswith("#") or l.startswith("month")]
hdr = [h for h in hdr if "Last row = partial" not in h and not h.startswith("# CAUTION") and not h.startswith("# Rows from label")]
hdr.insert(3, "# CAUTION: Yahoo bar labels are IST-midnight timestamps rendered in UTC, so label month = actual month - 1 (verified: label 202002 = Mar-2020 crash). Shift +1 when loading.")
hdr.insert(4, f"# Rows from label 202610 (Nov 2026) on are computed from month-end daily adjusted closes in data/raw/shared/yahoo_daily_prices.txt (same result as the monthly bars for 92 of the 94 full months 2019-2026 checked).")
body = [have[k] for k in sorted(have) if pd.Period(k[:4] + "-" + k[4:], "M") + 1 <= LAST]
(RAW / "india" / "markets_monthly_india.txt").write_text("\n".join(hdr + body))
print("markets rebuilt to", LAST, "US", cal[-1].date(), "India", ical[-1].date())
