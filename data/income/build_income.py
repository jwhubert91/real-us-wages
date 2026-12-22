#!/usr/bin/env python3
"""Rebuild the 100-city income table with Python 3.9+ and the standard library.

Run python3 build_income.py for the bundled Census extracts.
Run python3 build_income.py --online to fetch the original Census files.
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--online', action='store_true')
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
    if len(cities) != 100 or cities != sorted(cities, key=lambda c: -c['population']):
        raise ValueError('Expected 100 cities in order of decreasing population')
    for rank, row in enumerate(cities, 1):
        city, state = row['city'], row['state']
        name = ALIASES.get((city, state), city + ' city')
        geoid = by_name[name, state]
        value = int(income[geoid]['B06011_E001'])
        moe = int(income[geoid]['B06011_M001'])
        if row['rank'] != rank or value <= 0 or moe < 0:
            raise ValueError(f'Invalid rank, income or margin of error for {city}')
        row.update(geoid=geoid, censusName=geo[geoid]['NAME'], income=value, moe=moe)
    if {r['geoid'] for r in cities} != largest:
        raise ValueError('The 100-city population rosters differ. Review before updating.')
    (HERE / 'income.json').write_text(json.dumps(cities, indent=2) + '\n', encoding='utf8')
    print(f'Checked {len(cities)} distinct Census places and wrote income.json.')


if __name__ == '__main__':
    main()
