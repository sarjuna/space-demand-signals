"""Daily prices from the Yahoo download and basic return helpers."""
import numpy as np, pandas as pd

def load(path):
    """Return {ticker: Series of adjusted close indexed by trading date}."""
    S, cur, rows = {}, None, []
    for line in open(path):
        line = line.rstrip("\n")
        if not line or line.startswith("#"):
            continue
        if line.startswith("@@"):
            if cur:
                S[cur] = pd.Series(dict(rows), dtype=float).sort_index()
            cur, rows = line[2:].split("|")[0], []
            continue
        d, adj, close = line.split("|")
        if adj not in ("", "null", "NaN"):
            rows.append((pd.Timestamp(d), float(adj)))
    if cur:
        S[cur] = pd.Series(dict(rows), dtype=float).sort_index()
    return S

def logret(s):
    return np.log(s).diff().dropna()

def basket(S, members, cal, entry=None, exclude=()):
    """Equal-weight daily log return of members on calendar `cal`.
    entry: {ticker: date}; a member counts only on days strictly after that date."""
    cols = {}
    for t in members:
        if t in exclude or t not in S:
            continue
        r = logret(S[t]).reindex(cal)
        if entry and t in entry:
            r[r.index <= pd.Timestamp(entry[t])] = np.nan
        cols[t] = r
    D = pd.DataFrame(cols)
    return D.mean(axis=1), D.notna().sum(axis=1), D
