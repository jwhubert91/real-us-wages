#!/usr/bin/env python3
"""Rebuild the city income table and decade series with Python 3.9+.

Run python3 build_income.py for the bundled Census extracts.
Use --online for the 2025 files or --history-dir to import ACS CSVs.
The July 1, 2025 population roster and map coordinates are fixed in cities.json.
"""
import argparse
import csv
import io
import json
from pathlib import Path
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
ROOT = 'https://www2.census.gov/programs-surveys/acs/summary_file/2025/table-based-SF/'
PREFIX = '1600000US'  # Census place, no geographic component
HISTORY = HERE / 'sources' / 'b06011-history.csv'
# Geography IDs for the two places below the 2025 one-year publication threshold.
SMALL_PLACES = {
    ('Charleston', 'WV'): ('5414600', 'Charleston city, West Virginia'),
    ('Burlington', 'VT'): ('5010675', 'Burlington city, Vermont'),
}
# Use like-for-like periods over the entire decade. Cheyenne lacked a 2015
# one-year estimate. Census did not issue standard 2020 one-year estimates.
FIVE_YEAR = {*SMALL_PLACES, ('Cheyenne', 'WY')}
YEARS = {1: [y for y in range(2015, 2026) if y != 2020], 5: list(range(2014, 2025))}
ALIASES = {
    ('Honolulu', 'HI'): 'Urban Honolulu CDP',
    ('Boise', 'ID'): 'Boise City city',
    ('Nashville', 'TN'): 'Nashville-Davidson metropolitan government (balance)',
    ('Indianapolis', 'IN'): 'Indianapolis city (balance)',
    ('Louisville', 'KY'): 'Louisville/Jefferson County metro government (balance)',
    ('Lexington', 'KY'): 'Lexington-Fayette urban county',
    ('Anchorage', 'AK'): 'Anchorage municipality',
    ('Gilbert', 'AZ'): 'Gilbert town',
}


def read_places(path, online):
    if online:
        with urlopen(ROOT + path, timeout=90) as response:
            raw = response.read()
    else:
        raw = (HERE / 'sources' / Path(path).name).read_bytes()
    try:
        decoded = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        decoded = raw.decode('cp1252')
    rows = csv.DictReader(io.StringIO(decoded), delimiter='|')
    return {row['GEO_ID'][len(PREFIX):]: row for row in rows
            if row['GEO_ID'].startswith(PREFIX)}


def extract_history(folder, cities):
    """Project Census downloads onto matching places and total income columns."""
    rows = []
    for period, years in YEARS.items():
        places = {PREFIX + r['geoid']: r['censusName'] for r in cities
                  if r['incomePeriod'] == period}
        for year in years:
            if year == 2025:  # Already in the summary file.
                continue
            path = folder / f'ACSDT{period}Y{year}.B06011-Data.csv'
            with path.open(encoding='utf-8-sig', newline='') as source:
                found = {r['GEO_ID']: r for r in csv.DictReader(source)
                         if r['GEO_ID'] in places}
            for geoid, name in sorted(places.items()):
                r = found.get(geoid)
                if not r or r['NAME'] != name:
                    raise ValueError(f'Expected {name} ({geoid}) in {path}')
                value, moe = int(r['B06011_001E']), int(r['B06011_001M'])
                if value <= 0 or moe < 0:
                    raise ValueError(f'Invalid income or margin of error for {name} in {path}')
                rows.append([period, year, geoid, value, moe])
    with HISTORY.open('w', encoding='utf8', newline='') as dest:
        writer = csv.writer(dest, lineterminator='\n')
        writer.writerow(['period', 'year', 'GEO_ID', 'B06011_001E', 'B06011_001M'])
        writer.writerows(rows)


def read_history():
    history = {}
    with HISTORY.open(encoding='utf8', newline='') as source:
        for row in csv.DictReader(source):
            key = int(row['period']), int(row['year']), row['GEO_ID']
            value, moe = int(row['B06011_001E']), int(row['B06011_001M'])
            if key in history:
                raise ValueError(f'Duplicate Census observation {key}')
            history[key] = value, moe
    return history


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--online', action='store_true')
    parser.add_argument('--history-dir', type=Path, help='Directory with extracted data.census.gov B06011 files')
    args = parser.parse_args()
    geo = read_places('documentation/Geos20251YR.txt', args.online)
    income = read_places('data/1YRData/acsdt1y2025-b06011.dat', args.online)
    population = read_places('data/1YRData/acsdt1y2025-b01003.dat', args.online)
    # Compare the independent ACS roster with the fixed July 1 population ranking.
    # Counts can differ between the two programs. Keep the PEP values for ranking.
    by_name = {(r['NAME'].split(',')[0], r['STUSAB']): g for g, r in geo.items()
               if r['STUSAB'] != 'PR' and
               (' CDP,' not in r['NAME'] or r['NAME'].startswith('Urban Honolulu CDP,'))}
    largest = set(sorted(by_name.values(),
                         key=lambda g: int(population[g]['B01003_E001']), reverse=True)[:100])
    cities = json.loads((HERE / 'cities.json').read_text(encoding='utf8'))
    if len(cities) != 116 or cities != sorted(cities, key=lambda c: -c['population']):
        raise ValueError('Expected 116 cities in order of decreasing population')
    if len({r['state'] for r in cities}) != 51:
        raise ValueError('Expected every state and the District of Columbia')
    for rank, row in enumerate(cities, 1):
        city, state = row['city'], row['state']
        name = ALIASES.get((city, state), city + ' city')
        if (city, state) in SMALL_PLACES:
            geoid, census_name = SMALL_PLACES[city, state]
        else:
            geoid = by_name[name, state]
            census_name = geo[geoid]['NAME']
            if rank > 100:
                state_places = (g for (_, s), g in by_name.items() if s == state)
                if geoid != max(state_places, key=lambda g: int(population[g]['B01003_E001'])):
                    raise ValueError(f'Expected the largest city in {state}')
        if row['rank'] != rank:
            raise ValueError(f'Invalid rank for {city}')
        row.update(geoid=geoid, censusName=census_name,
                   incomePeriod=5 if (city, state) in FIVE_YEAR else 1)
    if {r['geoid'] for r in cities[:100]} != largest:
        raise ValueError('The 100-city population rosters differ. Review before updating.')
    if len({r['geoid'] for r in cities}) != len(cities):
        raise ValueError('Duplicate Census place')
    if args.history_dir:
        extract_history(args.history_dir, cities)
    history = read_history()
    for row in cities:
        geoid, period = row['geoid'], row['incomePeriod']
        years = YEARS[period]
        series = {}
        for year in years:
            if year == 2025:
                value = int(income[geoid]['B06011_E001'])
                moe = int(income[geoid]['B06011_M001'])
            else:
                value, moe = history.pop((period, year, PREFIX + geoid))
            if value <= 0 or moe < 0:
                raise ValueError(f'Invalid income or margin of error for {geoid} in {year}')
            series[year] = value
        row.update(income=series[years[-1]], moe=moe, incomeYear=years[-1],
                   pastIncome=series[years[0]], incomeHistory=series)
    if history:
        raise ValueError(f'Unexpected observations in {HISTORY}')
    (HERE / 'income.json').write_text(json.dumps(cities, indent=2) + '\n', encoding='utf8')
    print(f'Checked {len(cities)} distinct Census places and wrote income.json.')


if __name__ == '__main__':
    main()
