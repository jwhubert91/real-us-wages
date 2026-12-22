# Home sale prices

The 116 records use Redfin city boundaries and cover all residential home types, including condos. The current three-month median and number of sales come from each record’s linked Redfin city report. The region ID in that link distinguishes cities that share a name.

## Annual snapshots

For 115 cities, each year from 2016 to 2026 uses the three months ending November 30. The source is the [Redfin Data Center](https://www.redfin.com/news/data-center/downloads/) monthly Housing Market Tracker for all cities, updated December 3, 2026. The field is the non-seasonally-adjusted median sale price in dollars. Each 2026 value matches the corresponding city report. See [Redfin’s methodology](https://www.redfin.com/news/data-center/methodology/) for coverage. Redfin specifies noncommercial use with attribution.

New Orleans, region 14233, has missing prices in the bulk file. Its latest median of $326,844 comes from the [city report](https://www.redfin.com/city/14233/LA/New-Orleans/housing-market) for July through September 2026. For 2016–2025 the importer records the annual prices displayed in [TownRatings’ New Orleans sales chart](https://townratings.com/la/new-orleans/housing). These use Redfin monthly medians weighted by the number of sales, rounded to the nearest thousand dollars. Changing the window and aggregation makes the ten-year comparison approximate. The alternate source and limitation appear in the app and export.

Prices are nominal. Sales volume, the mix of properties sold, boundaries and data revisions can all change the medians. These are city snapshots and do not track the value of a fixed property.

## Refreshing the extracts

The repository contains the extracted prices needed to use the website and run the normal data build. To independently reproduce the history with the matching vintage of [all_cities.csv](https://redfin-public-data.s3.us-west-2.amazonaws.com/redfin_data_center/housing_market/monthly/all_cities.csv), run the following from the project root.

```sh
python3 data/homes/import_redfin.py ~/Downloads/all_cities.csv --output /tmp/verified-prices.json
diff data/homes/prices.json /tmp/verified-prices.json
```

The file is large. The importer streams it, verifies region names, dates and current prices, and requires all eleven snapshots per city. Later releases can revise history. Review any differences before updating the saved extract. Omit the output argument to write the extract to prices.json.
