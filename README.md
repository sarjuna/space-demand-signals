# Space Demand Signals

Website and code for the Space Demand Signals dashboards: India, the United States, global ITU satellite filings, and quantum computing as a comparison case.

Website: https://www.sarjuna.org/space-demand-signals/

Data to 9 December 2026. Data available on request.

## Contents

- `code/` analysis scripts and the site builder
- `index.html`, `india.html`, `us.html`, `global.html`, `quantum.html`, `methods.html` and `assets/` the website

## Running the code

The scripts need the data files in `data/`, which are available on request.

```
pip install -r requirements.txt
./run_all.sh
```

## Sources

GCAT (J. McDowell), Google Trends, Wikimedia page views, Yahoo Finance, Digital Sansad (Lok Sabha), GovTrack, the Federal Register, SEC EDGAR, USAspending, the FAA, Hacker News (Algolia), GDELT and the ITU Space Explorer.

## Citation

Sathiaseelan, A. (2026). *Space Demand Signals: Space Signals Index for India and the United States* [Dashboard and dataset]. Space Economy Initiative, Cambridge Judge Business School, University of Cambridge. https://www.sarjuna.org/space-demand-signals/
