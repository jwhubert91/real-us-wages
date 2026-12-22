"""Refresh three-month home price history from Redfin's all_cities.csv."""
import argparse
import csv
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
import json
from pathlib import Path
from urllib.parse import urlsplit

PRICES = Path(__file__).with_name("prices.json")
SOURCE = "https://www.redfin.com/news/data-center/downloads/"
MISSING = {"", "NA", "N/A", "NULL", "null"}
# New Orleans reports no medians in the December 2026 all-cities file.
# Read from the annual chart "Homes sold and typical sale price by year".
NEW_ORLEANS = {
    "historySource": "https://townratings.com/la/new-orleans/housing",
    "historyNote": "New Orleans uses rounded, sales-weighted monthly medians for 2016–2025 and the Redfin July–September median for 2026. The ten-year change is approximate.",
}
NOLA_THOUSANDS = [247, 245, 275, 281, 304, 336, 348, 329, 332, 325]


def extract(path, cities):
    """Stream the large city file. Region IDs disambiguate same-name cities."""
    history = {region: {} for region in cities}
    with path.open(encoding="utf-8-sig", newline="") as file:
        rows = csv.reader(file)
        header = next(rows)
        region, begin, end, price, name = map(header.index, [
            "REGION ID", "PERIOD BEGIN", "PERIOD END", "MEDIAN SALE PRICE NSA ($)", "REGION NAME"
        ])
        for row in rows:
            if not row or row[region] not in cities or row[price] in MISSING:
                continue
            city = cities[row[region]]
            last = date.fromisoformat(city["periodEnd"])
            stop = date.fromisoformat(row[end])
            if (stop.month, stop.day) != (last.month, last.day):
                continue
            if not last.year - 10 <= stop.year <= last.year:
                continue
            label = city["city"] + ", " + city["state"]
            if row[name].removesuffix(", DC") != label and row[name] != label:
                raise ValueError(f"Check Redfin region for {label}: {row[name]}")
            if date.fromisoformat(row[begin]) != date(stop.year, stop.month - 2, 1):
                raise ValueError(f"Unexpected window for {label}, {row[end]}")
            value = int(Decimal(row[price]).quantize(1, rounding=ROUND_HALF_UP))
            series = history[row[region]]
            if value <= 0 or (stop.year in series and series[stop.year] != value):
                raise ValueError(f"Check price for {label}, {row[end]}")
            series[stop.year] = value
    return history


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path, help="Redfin Data Center monthly all_cities.csv")
    parser.add_argument("--output", type=Path, default=PRICES)
    args = parser.parse_args()
    records = json.loads(PRICES.read_text())
    cities = {urlsplit(c["source"]).path.split("/")[2]: c for c in records}
    if len(records) != len(cities):
        raise ValueError("Duplicate Redfin region ID")

    history = extract(args.csv, cities)
    for region, city in cities.items():
        series = history[region]
        end = date.fromisoformat(city["periodEnd"]).year
        for field in list(city):
            if field.startswith("history"):
                del city[field]
        if region == "14233" and not series and end == 2026:
            series = {2016+i: n*1000 for i, n in enumerate(NOLA_THOUSANDS)}
            series[end] = city["medianSalePrice"]
            city.update(NEW_ORLEANS)
        else:
            city["historySource"] = SOURCE
        if len(series) != 11:
            raise ValueError(f"Missing annual prices for {city['city']}: {sorted(set(range(end-10, end+1))-series.keys())}")
        if series[end] != city["medianSalePrice"]:
            raise ValueError(f"Review updated {city['city']} price {series[end]} against current snapshot")
        city["history"] = {str(year): series[year] for year in range(end-10, end+1)}
    args.output.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")
    print(f"Imported ten years of changes for {len(records)} cities.")


if __name__ == "__main__":
    main()
