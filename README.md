# Real US Wages

Compare median individual income, home sale prices and affordability in 116 US cities. The map includes the original 100 largest cities and the largest city in each of the 16 previously unrepresented states. Washington, DC is included.

## Overall ranking

Map colors in Overall and Labor health show rank ranges. Rank #1 is best. The map, city panel, search and city comparisons show labeled ranks. Conclusions and Rankings also show scores out of 100. Exact ties share a rank. Displayed scores are rounded, so two cities can display the same score and have different ranks. The CSV includes the labor health rank alongside its score.

Overall ranks the lowest **median home sale price ÷ (estimated post-tax full-time earnings × share of residents aged 25–54 working full time all year)** first. The score reports the percentage of other cities with a higher multiple, counting ties as half. Labor health and individual affordability remain separate comparisons. No percentile weights enter the multiple.

**Recommended destinations** meet or exceed the median share of residents aged 25–54 who usually worked 35 or more hours a week for 50 or more weeks in the past year. The median uses all 116 city shares, unrounded and equally weighted. Currently 58 cities qualify at a cutoff of 65.92%. Ties at the median qualify. This screen preserves every Overall rank and score. The map marks qualifying cities with a dark center. The Overall table highlights them and offers an optional filter. Searching and sorting never change the cutoff. This comparison describes residents, not a newcomer’s odds of getting a job.

Worker pay comes from [ACS B24022](https://data.census.gov/table/ACSDT1Y2025.B24022), field 001, for civilian employed people aged 16+ usually working at least 35 hours per week for 50 or more weeks. We apply the existing single-filer income tax model to the median. The CSV includes gross earnings, the Census margin of error, estimated net earnings and the resident counts used for the employment share. The other income and historical views retain B06011.

The employment adjustment uses the observed share of **all** residents aged 25–54 who usually worked at least 35 hours a week for 50 or more weeks in the past 12 months. The denominator includes discouraged job seekers and people outside the labor force by choice. It does not distinguish voluntary from involuntary part-time work or measure a newcomer’s hiring probability. A 10% relative improvement in either earnings or the work share reduces the multiple by 1 − 1/1.10, about 9.1%. This proportional relationship is a modeling assumption, not an empirically estimated effect.

Run `python3 data/labor/import_overall.py` to refresh the pinned ACS extracts and `node scripts/build.mjs` to regenerate city metrics. The importer also accepts a directory of Census summary files. Earnings use the same periods as B23027. Burlington, Vermont and Charleston, West Virginia use 2020–2024 for both earnings and work history. Other cities use 2025.

For each Census place in [2025 B23027](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/acsdt1y2025-b23027.dat), sum fields 014 and 019 for residents meeting the hours and weeks thresholds and 012 and 017 for all residents aged 25–54. Use [2020–2024 B23027](https://data.census.gov/table/ACSDT5Y2024.B23027?g=160XX00US5010675,5414600) for Burlington, Vermont and Charleston, West Virginia. Sum fields 013 and 018 for anyone who worked in the past 12 months. Store these counts as fullTimeWorkers, workPopulation and workedPastYear in the labor inputs. Filtering and alternative sorts retain each city's overall rank.

## Run locally

Use Node.js 18 or newer. Run this in the project folder or double-click `Start.command` on macOS.

```sh
npm run dev
```

The server opens the map in your default browser on macOS. It listens on 127.0.0.1 and tries port 8399 first. If the port is occupied, use the URL printed in Terminal. Press Control-C to stop. To leave the browser closed, use `npm run dev -- --no-open`.

The server, tests and offline build use Node’s standard library. No package install is needed for these tasks.

## Using the map, conclusions and rankings

- The headline states the question the ranking answers: where an ordinary American can find steady work and buy a home. The three highest-ranked recommended destinations sit beside it, labeled with their original Overall ranks. Selecting one opens that city in the Overall view.
- **Post-tax** is the default. It deducts estimated federal, state and applicable local income and employment taxes. Select the tax amount in the city panel for a breakdown. **Pre-tax** uses the published median.
- **Latest** shows a home price as a multiple of annual income. The panel also shows the share of the price covered by a year’s income. For example, an 8× ratio corresponds to 12.5%.
- **10-year change** shows the percentage change in the chosen metric. Rising price-to-income ratios indicate falling affordability. The city panel shows the trend and a link to annual figures with total dollar and percentage changes. Select the rank to explore the city distribution.
- **Conclusions** starts with the selected city’s job and housing outlook. Select **Moving here?** on the map to jump to it. The outlook uses current labor health and affordability even when the chart shows the past decade’s changes. Overall uses employment-adjusted post-tax worker earnings. Its supplemental housing comparison and the Labor health view use post-tax individual income. Other views follow the selected income basis. Rounded scores below 40, from 40 to 59, and from 60 up indicate weaker, typical and stronger relative conditions. The summary combines these bands without changing the overall score.
- The work comparison covers all residents aged 25–54, including those outside the labor force. It cannot predict whether an individual newcomer will get or keep a job. The home comparison uses individual income across earners, including part-time workers. It does not estimate mortgage eligibility. The chart and two findings below follow the active view. Each city counts equally, and sorting or filtering the rankings leaves the full comparison group unchanged.
- Select **Rankings** to sort and filter the full sample. Its four tables are Overall, Labor health, Income & prices (the latest figures) and 10-year change. Labor health figures show their survey period only where it differs from the usual year. Select a row to return to that city on the map. All three sections share the applicable tax and time selections. Hold Control or Command while scrolling to zoom the map. **Download CSV** includes both income bases, tax components, price history, sources and comparisons for all cities.

## Data and assumptions

- [Census income](data/income/README.md) uses American Community Survey table B06011 for people aged 15 and older with income. Most cities use 2015–2025 one-year estimates, leaving the missing standard 2020 observation blank. Burlington, Vermont, Charleston, West Virginia, and Cheyenne, Wyoming use five-year estimates ending in 2014–2024.
- [Home prices](data/homes/README.md) use Redfin all-home-type three-month medians for September–November 2016 through 2026. New Orleans uses July–September 2026 and approximate historical annual figures from TownRatings.
- [Tax calculations and sources](data/taxes/README.md) assume a single adult with no dependents, living and working in the city and treating all income as wages. All observations use the same 2025 tax rules. Excludes Social Security, Medicare and other payroll contributions. Earlier post-tax amounts are hypothetical.
- Each ratio pairs the price and income observation the same number of years before the latest available figures. The 2026 price uses 2025 income for most cities and 2024 income for the three smaller cities. All changes include inflation. The app leaves missing ratios blank.
- Each city has equal weight in the sample median. Population ranks are within this sample. Redfin and Census city boundaries can differ.

## Why we removed 10-year projections

Our former model blended recent and longer-term growth rates. For Seattle, it extended estimated median post-tax individual income from $65,862 in 2025 to about $101,000 in 2035. Holding the model’s home price estimate fixed, changing annual income growth from 4.4% to 2.5% flipped the result from improving affordability to worsening affordability.

Interest rates, tech hiring, stock compensation and housing supply can change course. Who moves in or out can shift the median even when existing residents’ pay stays flat. Regression to the mean is plausible after unusually strong growth, but we couldn’t reliably estimate how far or how quickly growth might slow, or how much weight to give each factor. We removed the forecasts from the site and CSV and kept the latest figures and historical changes.

## Edit and rebuild

The files in `dist/` are the editable site. Refresh the browser after edits. The site works as a static folder. The offline HTML file embeds its own scripts, fonts and data.

| Files | Role |
| --- | --- |
| `index.html`, `style.css` | Layout, controls and methodology |
| `app.js`, `map.js` | City details, charts, comparisons, filters and map |
| `metrics.js`, `taxes.js` | History, tax estimates, ratios, sorting and CSV |
| `cities.js`, `atlas.js` | Generated data and projected geography |
| `skyline.js`, `landmarks.js`, `icons.js`, `fonts/` | Illustrations, icons, fonts and licenses |
| `social-card.png` | Image shown when the site’s link is shared |

To regenerate city data, install the D3 development dependency with `npm install` and use Python 3.9 or newer. The following commands read the bundled sources, verify the data, taxes, rankings and HTTP handling, and refresh both the offline HTML and CSV.

```sh
npm run data
npm test
npm run build
```

The link preview image shows the top three recommended destinations, so redraw it whenever the rankings change. `npm run card` draws `dist/social-card.png` and a larger image for posts in `launch/` from the current data. It needs Google Chrome, or another Chromium-based browser named in the `CHROME` environment variable.

The offline bundler supports one-line imports of named exports without aliases. Add new modules to its ordered source list before their callers.

Map inputs come from [PublicaMundi](https://github.com/PublicaMundi/MappingAPI/blob/master/data/geojson/us-states.json) and [Natural Earth](https://www.naturalearthdata.com/). D3 geographic projections position the continental states and the Alaska and Hawaii insets.

## Labor health

The map, rankings, city comparisons and CSV use one labor snapshot regardless of the selected tax basis or time period. The score compares only the cities in this dataset. It does not measure pay, job growth, skill mismatch or labor force participation.

The bundled inputs in `data/labor/inputs.json` use Census place identifiers and state codes. To refresh them, match the following fields and run `npm run data`, `npm test` and `npm run build`. Update period labels and source links when changing vintages.

- Census American Community Survey B23025 fields 003, 004 and 005 give civilian labor force, employed and unemployed counts. Use [2025 one-year data](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/acsdt1y2025-b23025.dat) for 114 cities and [2020–2024 five-year data](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b23025.dat) for Burlington, Vermont and Charleston, West Virginia. Match GEO_ID to 1600000US followed by the seven-digit place identifier.
- [Bureau of Labor Statistics 2025 geographic profile, table 26](https://www.bls.gov/opub/geographic-profile/2025/home.htm#table26) gives state totals in thousands. Multiply city unemployment by the statewide fraction unemployed for 27 weeks or more.
- [Bureau of Labor Statistics 2025 state underutilization rates](https://www.bls.gov/lau/stalt25q4.htm) give U-3 through U-6 in percent. Their difference represents involuntary part-time work relative to the expanded labor force. Divide that difference by (100 − U-5) to get the fraction of employed people working part time for economic reasons. Multiply by city employment.
- For ages 25–54, [B23001](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/acsdt1y2025-b23001.dat) age totals use fields 024, 031, 038, 045, 110, 117, 124 and 131. Where unavailable, [C23001](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/acsdt1y2025-c23001.dat) uses 017, 024, 063 and 070. For each field subtract the military count two fields later and take the civilian employed count four fields later. Use [2020–2024 B23001](https://data.census.gov/table/ACSDT5Y2024.B23001?g=160XX00US1077580,2360545,5010675,5414600) for Wilmington, Delaware, Portland, Maine, Burlington, Vermont and Charleston, West Virginia. The prime-age employment rate divides the employed total by the civilian population in that age range.

Both state sources exclude October 2025. Given state percentages, discouraged workers per 100 labor force participants equal 100 × (U-4 − U-3) / (100 − U-4). Replace U-4 with U-5 for the marginally attached, including discouraged workers. Scale by city labor force to obtain rough counts. The modeled U-6 numerator adds unemployed, marginally attached and involuntary part-time counts. Divide by labor force plus marginally attached. The two modeled shares are constant within a state. State rounding, sampling error, geographic differences and timing limit precision. These estimates do not identify everyone who has stopped looking for work.

`scripts/labor.mjs` combines city survey rates for working 35+ hours a week for 50+ weeks (45%), working at any point in the past 12 months (25%), current civilian employment (20%) and 100% minus the unemployment rate (10%). The first three use ages 25–54, the last uses the civilian labor force aged 16 and over. The score is 100 times the fraction of other cities with lower weighted totals, counting ties as half. State-based estimates are supplementary and do not affect scores. The interface rounds to whole points and labels scores of 0–19 weak, 20–39 below average, 40–59 typical, 60–79 above average and 80–100 strong. Filtering keeps the full comparison group.
