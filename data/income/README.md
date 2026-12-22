# Real US Wages · Individual income

The map covers the 100 most populous U.S. cities plus the largest city in each of the 16 remaining states. The 116 places include Washington, D.C. The population rank is within this sample. The roster uses Urban Honolulu CDP and the balance of applicable consolidated cities. It excludes territories and other unincorporated census-designated places.

## Which income is measured?

The Census Bureau's American Community Survey (ACS) table **B06011** gives the median income of people age 15 and older with income in the past 12 months. The first estimate covers all places of birth. Income includes earnings and other sources. `income` and `moe` hold the most recent estimate and its 90% margin of error. Income is in each release's end-year dollars, so the ten-year change includes inflation. Changes in city boundaries and the mix of residents can also affect the results. The app does not test changes for statistical significance.

| Cities | ACS period | Decade endpoints |
| --- | --- | --- |
| 113 cities | One year | 2015 and 2025 |
| Cheyenne, WY · Charleston, WV · Burlington, VT | Five years | 2010–2014 and 2020–2024 |

The [one-year publication threshold](https://www.census.gov/programs-surveys/acs/guidance/estimates.html) is 65,000 residents. Burlington and Charleston fall below it, and Cheyenne lacked one-year coverage in 2015. These three use the same five-year series at both ends of the comparison. The bundled history retains all five-year releases ending in 2014–2024. Adjacent releases overlap by four years. [Census comparison guidance](https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data.html) recommends comparing non-overlapping periods. There is no standard 2020 one-year estimate. The history leaves that year out.

`incomeHistory` maps release end years to estimates. `incomeYear` is the latest end year, `incomePeriod` is 1 or 5, and `pastIncome` is the estimate ending ten years earlier.

## Rebuilding the data

Run `python3 build_income.py` in this directory to regenerate `income.json` offline with Python 3.9 or later. The script checks population ordering, coverage, geography IDs, income values and margins of error.

- For the 2025 one-year files, use `--online` to read the original [B06011 summary file](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/acsdt1y2025-b06011.dat), [geographic identifiers](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/documentation/Geos20251YR.txt) and [population table](https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/data/1YRData/acsdt1y2025-b01003.dat) instead of the bundled place extracts. The summary file labels the estimate and margin of error `B06011_E001` and `B06011_M001`.
- To rebuild `sources/b06011-history.csv`, download [B06011 for all U.S. places](https://data.census.gov/table/ACSDT1Y2015.B06011?g=010XX00US$1600000) from data.census.gov. In the ZIP dialog select ACS one-year releases for 2015–2019 and 2021–2024, and [five-year releases](https://data.census.gov/table/ACSDT5Y2024.B06011?g=010XX00US$1600000) for 2014–2024. Extract the archive and run `python3 build_income.py --history-dir /path/to/extracted/folder`. The importer matches each geographic identifier and Census name before keeping `B06011_001E` and `B06011_001M` from the corresponding CSVs.

## Population and coordinates

`cities.json` uses [July 1, 2025 Census population estimates](https://www.census.gov/data/tables/time-series/demo/popest/2020s-total-cities-and-towns.html). For cities above 100,000, population and [2020 Gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2020.html) locations come from the [U.S. city population table](https://en.wikipedia.org/wiki/List_of_United_States_cities_by_population). The ACS population table provides an independent check on the top 100 cities and the additional state leaders in its coverage. Its population estimates can differ from the July estimates.

The five smaller cities use Census QuickFacts populations and individual city article coordinates rounded to hundredths of a degree.

| City | Population | Coordinates |
| --- | ---: | --- |
| Wilmington, DE | [73,512](https://www.census.gov/quickfacts/fact/table/wilmingtoncitydelaware/HSD310223) | [39.75, −75.55](https://en.wikipedia.org/wiki/Wilmington,_Delaware) |
| Portland, ME | [69,911](https://www.census.gov/quickfacts/fact/table/portlandcitymaine/DIS010224) | [43.65, −70.17](https://en.wikipedia.org/wiki/Portland,_Maine) |
| Cheyenne, WY | [66,507](https://www.census.gov/quickfacts/fact/table/cheyennecitywyoming/POP715224) | [41.12, −104.79](https://en.wikipedia.org/wiki/Cheyenne,_Wyoming) |
| Charleston, WV | [46,117](https://www.census.gov/quickfacts/fact/table/charlestoncitywestvirginia/PST045224) | [38.35, −81.63](https://en.wikipedia.org/wiki/Charleston,_West_Virginia) |
| Burlington, VT | [44,019](https://www.census.gov/quickfacts/fact/table/burlingtoncityvermont/POP715223) | [44.48, −73.21](https://en.wikipedia.org/wiki/Burlington,_Vermont) |
