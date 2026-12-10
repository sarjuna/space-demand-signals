# Space Demand Signals

Data and code for the Space Demand Signals dashboards: India, the United States, global ITU satellite filings, and quantum computing as a comparison case.

Website: https://sarjuna.github.io/space-demand-signals/

## Contents

- `data/raw/` source files as downloaded (each file's header gives its source and date)
- `data/derived/` analysis outputs used by the web pages
- `data/csv/` the data as CSV tables, see `data/csv/README.md`
- `code/` analysis scripts and the site builder
- `index.html`, `india.html`, `us.html`, `global.html`, `quantum.html`, `methods.html` and `assets/` the website

## Running the code

```
pip install -r requirements.txt
./run_all.sh
```

## Sources

GCAT (J. McDowell), Google Trends, Wikimedia page views, Yahoo Finance, Digital Sansad (Lok Sabha), GovTrack, the Federal Register, SEC EDGAR, USAspending, the FAA, Hacker News (Algolia), GDELT and the ITU Space Explorer.

## Citation

Sathiaseelan, A. (2026). *Space Demand Signals: Space Signals Index for India and the United States* [Dashboard and dataset]. Space Economy Initiative, Cambridge Judge Business School, University of Cambridge. https://sarjuna.github.io/space-demand-signals/
