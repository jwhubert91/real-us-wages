"""Refresh the Overall inputs from ACS summary files, optionally using a local directory."""
import json
import sys
from pathlib import Path
from urllib.request import urlopen

target = Path(__file__).with_name('inputs.json')
data = json.loads(target.read_text())
cities = data['cities']


def rows(period, table, places):
    year, span = (2025, 1) if period == '2025' else (2024, 5)
    name = f'acsdt{span}y{year}-{table.lower()}.dat'
    url = (f'https://www2.census.gov/programs-surveys/acs/summary_file/{year}/'
           f'table-based-SF/data/{span}YRData/{name}')
    with (open(Path(sys.argv[1]) / name, 'rb') if len(sys.argv)>1 else urlopen(url, timeout=180)) as source:
        fields = next(source).decode('utf-8-sig').strip().split('|')
        for line in source:
            if not line.startswith(b'1600000US'):
                continue
            code = line[9:16].decode()
            if code in places:
                yield code, dict(zip(fields, line.decode().strip().split('|')))


for period in ['2025', '2020–2024']:
    wanted = {g for g,c in cities.items() if c['period']==period}
    for g,row in rows(period, 'B24022', wanted):
        earnings, margin = int(row['B24022_E001']), int(row['B24022_M001'])
        if earnings <= 0 or margin < 0:
            raise ValueError(g)
        cities[g].update(workerGross=earnings, workerMargin=margin)
        wanted.remove(g)
    if wanted:
        raise ValueError(wanted)
target.write_text(json.dumps(data, indent=2)+'\n')
