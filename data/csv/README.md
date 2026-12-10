# CSV tables

CSV tables behind the dashboards, made from the raw files in `data/raw/`. One folder per section: `india/`, `us/`, `global/`, `quantum/` and `shared/`.

Conventions:
- `month` is `YYYY-MM`, and monthly panels run from 2016-01 to 2026-10 (130 rows).
- An empty cell means the value is missing, not zero.
- Returns are **log returns**. A monthly return is the sum of daily log returns within the calendar month.

## Files

Every value in the raw files appears in these tables; `code/site/audit_csv.py` checks this.

### United States (`us/`)
| File | Rows | What it holds |
|---|---|---|
| `us_monthly.csv` | 130 | Main monthly panel. Launches (total, failures, SpaceX, other commercial, government, Rocket Lab NZ); US owned satellites by owner; 11 Google Trends terms; 11 Wikipedia articles per million plus the total; Hacker News story counts, mean VADER score and negative/positive shares; `PAI` and `NAI`; basket, S&P 500, UFO and SPCX log returns and excess returns; event dummies |
| `us_index_components_z.csv` | 130 | z-scored components of PAI and NAI |
| `us_launches_monthly.csv` | 142 | Launches by provider type, full GCAT range from 2015-01 |
| `us_satellites_monthly.csv` | 142 | US owned satellites by owner, full range from 2015-01 (catalogue complete only to 2026-07) |
| `us_launch_failures.csv` | 18 | Each failed US orbital launch, with GCAT launch code |
| `us_wikipedia_views.csv` | 130 | Raw monthly user views for the 11 articles and total English Wikipedia |
| `us_markets_monthly_2019_2026.csv` | 85 | Market series from 2019-10 |
| `us_events.csv` | 14 | Event study (market adjusted, superseded on the site by `us_events_market_model.csv`): t0, members, CAR [0,+1] and [0,+5] in %, t-statistics, for the basket and UFO |
| `us_events_market_model.csv` | 16 | Event study used on the site and in the working paper: market model estimated over days −120 to −11; CAR [0,+1], [0,+5] and pre-window, with t-statistics, leave-one-firm-out range and UFO |
| `us_event_windows_daily.csv` | 63 | Daily basket abnormal returns, days −10 to +10, for the IFT-5, SpaceX IPO and Artemis II windows |
| `us_congress_space_bills.csv` | 415 | Every space indexed bill or resolution, 113th–119th Congress, with title and topic code |
| `us_congress_totals.csv` | 7 | All bills vs space bills per Congress |
| `us_federal_register_annual.csv` | 13 | Space related Federal Register documents per year, by type and agency |
| `us_federal_register_selected.csv` | 99 | Rules, proposed rules and presidential documents with dates and titles |
| `us_faa_licensed_operations.csv` | 10 | FAA licensed launches and re-entries, FY2015–FY2024 |
| `us_federal_contracts.csv` | 825 | Federal contract obligations (US$m) to 25 commercial space firms by agency (NASA, DoD, all) and fiscal year FY2016–FY2026, from USAspending.gov |
| `global/global_leo_filings_by_country.csv` | 94 | Active ITU LEO filings by notifying administration: filings by notice type, receipt period, networks, satellites in filings, and satellites with repeated identical filings counted once (ITU Space Explorer, BR IFIC 3086) |
| `global/global_leo_filings_by_year.csv` | 29 | Active ITU LEO filings by year of receipt and notice type |
| `global/global_largest_leo_filings.csv` | 40 | The 40 largest LEO networks by satellites in filings |
| `global/global_active_ngso_notices.csv` | 3,756 | Every active non-geostationary notice at BR IFIC No 3086: notice type, provision, receipt date, perigee and apogee (km) and satellite numbers |
| `global/global_rwanda_networks.csv` | 22 | Rwanda's LEO networks with satellites in filings and the family used for the cautious count |
| `global/global_who_files_for_orbit_figure.csv` | 12 | Data for the figure "Who files for orbit": top ten administrations by satellites as listed and with repeated identical filings counted once, the other 84, and the total |
| `quantum/quantum_monthly.csv` | 130 | Quantum comparison: Google Trends (5 terms), Wikipedia views (5 articles), Hacker News stories, Field and Firm Attention Indices, Jan 2016–Oct 2026 |
| `quantum/quantum_markets_monthly.csv` | 61 | Quantum basket (IonQ, Rigetti, D-Wave), basket incl. QCI, S&P 500 and QTUM monthly log returns, Oct 2021–Oct 2026 |
| `quantum/quantum_events.csv` | 6 | Quantum event studies (Willow, Nvidia CEO remark, Majorana 1, each with an alternative day 0) |
| `quantum/quantum_revenue_quarterly.csv` | 84 | Quarterly revenue of IonQ, Rigetti, D-Wave and Quantum Computing Inc from SEC XBRL (Q4 derived where marked) |
| `quantum/quantum_sec_edgar.csv` | 11 | EDGAR full text hits for "quantum computing", 10-K and all forms, 2016–2026 |
| `quantum/quantum_federal_contracts.csv` | 198 | Federal contract obligations (US$m) to nine quantum firms, DoD and all agencies, FY2016–FY2026 |
| `us_annual.csv` | 11 | Annual launches, satellites, mean indices, FAA licensed operations (fiscal year) and SEC full text hits, 2016–2026 |

### India (`india/`)
| File | Rows | What it holds |
|---|---|---|
| `india_monthly.csv` | 130 | Main monthly panel. Orbital launches and failures; commercial satellites; 10 Google Trends terms; 14 Wikipedia series per million plus the total; Hacker News count and sentiment; `PAI` and `CAI` (NewSpace index, from 2020-09); basket and Nifty log returns and excess; flagship dummy |
| `india_index_components_z.csv` | 130 | z-scored components of PAI and CAI |
| `india_launches.csv` | 84 | Each Indian launch from 2015: date, vehicle, flight, mission, agency, GCAT code, category, site, orbital/success/private flags |
| `india_satellites_annual.csv` | 12 | Indian satellites per year, government vs non-government, 2015–2026 |
| `india_nongov_payloads.csv` | 34 | Each non-government Indian satellite (academic and commercial), with launch ID |
| `india_wikipedia_views.csv` | 136 | Raw monthly user views for the 13 articles and total English Wikipedia, from 2015-07 |
| `india_markets_monthly.csv` | 130 | Basket and Nifty monthly log returns as pulled, months corrected for Yahoo's labelling; 2026-11 is a partial month not used in the analysis |
| `india_events.csv` | 9 | Event study results (market adjusted, superseded on the site by `india_events_market_model.csv`) |
| `india_events_market_model.csv` | 12 | Event study used on the site and in the working paper: market model estimated over days −120 to −11, with alternative day-0 timings |
| `india_events_robustness_5firm.csv` | 9 | Same events with the basket limited to the five most space exposed firms |
| `india_event_window_chandrayaan3_daily.csv` | 21 | Daily abnormal returns, days −10 to +10, around the Chandrayaan-3 landing |
| `india_funding_reports.csv` | 20 | Published space startup funding figures by source and publication date, plus IN-SPACe application and authorisation counts |
| `india_lok_sabha_sessions.csv` | 37 | Lok Sabha space questions per session, by topic |
| `india_lok_sabha_newspace_titles.csv` | 86 | Titles of the questions classified as NewSpace |
| `india_gdelt_tone_daily.csv` | 61 | GDELT daily news tone for "isro" (last three months only) |

### Both countries (`shared/`)
| File | Rows | What it holds |
|---|---|---|
| `hackernews_monthly.csv` | 260 | Monthly Hacker News story counts (all, state, NewSpace), mean VADER score overall and by group, negative/positive shares and points, for the US and India |
| `hackernews_event_windows.csv` | 22 | Headline sentiment in the 7 days after each event vs days −60 to −8, US and India |
| `space_signals_index_india_quarterly.csv`, `space_signals_index_us_quarterly.csv` | 39 each | Space Signals Index by complete quarter: attention, buildout, gap, robustness variants (Google only, Wikipedia only, leave-one-out min/max) and component counts |
| `space_signals_index_india_monthly.csv`, `space_signals_index_us_monthly.csv` | 119 each | Same, monthly from 2016-12 (each value covers the trailing 12 months) |

| `var_granger_results.csv` | 12 | VAR Granger F-tests in both directions for the four models, with lags by AIC, BIC and fixed at 3: lags, p-values, F statistics, stability and residual whiteness |
| `var_impulse_responses.csv` | 52 | Cumulative orthogonalised impulse responses (0–12 months) for each model, lead only ordering, with standard errors |

### Time series tests (VAR)

`code/var/run_var.py` fits four two variable VARs (attention change with excess returns, and with launches, for each country) and writes the tables above. The no dummies and pre-June-2026 robustness versions, plus event dummy coefficients and FEVD, are in `data/derived/var/var_results.json`. See the Methods page.

### Space Signals Index

`code/index/build_index.py` builds it from `*_index_components_z.csv` (attention) and `*_monthly.csv` (launches and commercial satellites). Values are scaled so that 100 = the January 2016 to December 2025 average and 10 points = one standard deviation; gap = attention − buildout. The baseline is fixed, so new months never revise earlier values. August to October 2026 are provisional: the satellite component is held at its July 2026 value because the GCAT satellite catalogue is complete only to July. See the Methods page for details and robustness.
| `hackernews_top_stories.csv` | 17 | Most upvoted stories in each event window, US and India |

Author: Dr Arjuna Sathiaseelan, Space Economy Initiative, Centre for India and Global Business, Cambridge Judge Business School.
