# Real US Wages

Compare median individual income, home sale prices and affordability in 116 US cities. The map includes the original 100 largest cities and the largest city in each of the 16 previously unrepresented states. Washington, DC is included.

## Run locally

Use Node.js 18 or newer. Run this in the project folder or double-click `Start.command` on macOS.

```sh
npm run dev
```

The server opens the map in your default browser on macOS. It listens on 127.0.0.1 and tries port 8399 first. If the port is occupied, use the URL printed in Terminal. Press Control-C to stop. To leave the browser closed, use `npm run dev -- --no-open`.

The server, tests and offline build use Node’s standard library. No package install is needed for these tasks.

## Using the map and rankings

- **Post-tax** is the default. It deducts estimated federal, state and applicable local income and employment taxes. Select the tax amount in the city panel for a breakdown. **Pre-tax** uses the published median.
- **Latest** shows a home price as a multiple of annual income. The panel also shows the share of the price covered by a year’s income. For example, an 8× ratio corresponds to 12.5%.
- **10-year change** shows the percentage change in the chosen metric. Rising price-to-income ratios indicate falling affordability. The city panel shows the trend and a link to annual figures with total dollar and percentage changes. Select the rank to explore the city distribution.
- **10-year projection** extends each city’s price and selected income series at their respective compound annual growth rates over the preceding decade. We round each annual projection to whole dollars before recomputing the ratio and income share. The price year advances to 2036, and income to 2035 or 2034 depending on the original survey. Post-tax mode extrapolates the historical net income series directly. Future taxes and population are not forecast. This is a nominal constant-growth scenario. The CSV includes the projected endpoints for both tax modes.
- Scroll below the map or select **Rankings** to sort and filter the full sample. Select a row to return to that city on the map. Both sections share tax and time selections. Hold Control or Command while scrolling to zoom the map. **Download CSV** includes both income bases, tax components, price history, sources and comparisons for all cities.

## Data and assumptions

- [Census income](data/income/README.md) uses American Community Survey table B06011 for people aged 15 and older with income. Most cities use 2015–2025 one-year estimates, leaving the missing standard 2020 observation blank. Burlington, Vermont, Charleston, West Virginia, and Cheyenne, Wyoming use five-year estimates ending in 2014–2024.
- [Home prices](data/homes/README.md) use Redfin all-home-type three-month medians for September–November 2016 through 2026. New Orleans uses July–September 2026 and approximate historical annual figures from TownRatings.
- [Tax calculations and sources](data/taxes/README.md) assume a single adult with no dependents, living and working in the city and treating all income as wages. All observations use the same 2025 tax rules. Excludes Social Security, Medicare and other payroll contributions. Earlier post-tax amounts are hypothetical.
- Each ratio pairs the price and income observation the same number of years before the latest available figures. The 2026 price uses 2025 income for most cities and 2024 income for the three smaller cities. All changes include inflation. The app leaves missing ratios blank.
- Each city has equal weight in the sample median. Population ranks are within this sample. Redfin and Census city boundaries can differ.

## Edit and rebuild

The files in `dist/` are the editable site. Refresh the browser after edits. The site works as a static folder. The offline HTML file embeds its own scripts, fonts and data.

| Files | Role |
| --- | --- |
| `index.html`, `style.css` | Layout, controls and methodology |
| `app.js`, `map.js` | City details, charts, comparisons, filters and map |
| `metrics.js`, `taxes.js` | History, tax estimates, ratios, sorting and CSV |
| `cities.js`, `atlas.js` | Generated data and projected geography |
| `skyline.js`, `landmarks.js`, `icons.js`, `fonts/` | Illustrations, icons, fonts and licenses |

To regenerate city data, install the D3 development dependency with `npm install` and use Python 3.9 or newer. The following commands read the bundled sources, verify the data, taxes, rankings and HTTP handling, and refresh both the offline HTML and CSV.

```sh
npm run data
npm test
npm run build
```

The offline bundler supports one-line imports of named exports without aliases. Add new modules to its ordered source list before their callers.

Map inputs come from [PublicaMundi](https://github.com/PublicaMundi/MappingAPI/blob/master/data/geojson/us-states.json) and [Natural Earth](https://www.naturalearthdata.com/). D3 geographic projections position the continental states and the Alaska and Hawaii insets.

## Labor health

The map, rankings, city comparisons and CSV use one labor snapshot, independent of taxes and housing projections. The score compares only the cities in this dataset. It does not measure pay, job growth, skill mismatch or labor force participation.

The bundled inputs in `data/labor/inputs.json` use Census place identifiers and state codes. To refresh them, match the following fields and run `npm run data`, `npm test` and `npm run build`. Update period labels and source links when changing vintages.

- Census American Community Survey B23025 fields 003, 004 and 005 give civilian labor force, employed and unemployed counts. Use [2025 one-year data](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/acsdt1y2025-b23025.dat) for 114 cities and [2020–2024 five-year data](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b23025.dat) for Burlington, Vermont and Charleston, West Virginia. Match GEO_ID to 1600000US followed by the seven-digit place identifier.
- [Bureau of Labor Statistics 2025 geographic profile, table 26](https://www.bls.gov/opub/geographic-profile/2025/home.htm#table26) gives state totals in thousands. Multiply city unemployment by the statewide fraction unemployed for 27 weeks or more.
- [Bureau of Labor Statistics 2025 state underutilization rates](https://www.bls.gov/lau/stalt25q4.htm) give U-5 and U-6 in percent. Their difference represents involuntary part-time work relative to the expanded labor force. Divide that difference by (100 − U-5) to get the fraction of employed people working part time for economic reasons. Multiply by city employment.

Both state sources exclude October 2025. These two modeled counts assume statewide shares apply locally. All three displayed rates use the city's civilian labor force. Within a state the estimated underemployment rate varies only with the employed share of the labor force. State input rounding, survey sampling error and the different time spans limit precision.

`scripts/labor.mjs` adds unemployment, estimated long-term unemployment and estimated underemployment rates. This intentionally weights long spells twice. Lower sums score higher. The score is 100 times the fraction of other cities with higher sums, counting ties as half. The interface rounds to whole points and labels scores of 0–19 weak, 20–39 below average, 40–59 typical, 60–79 above average and 80–100 strong. Filtering keeps the full comparison group.
