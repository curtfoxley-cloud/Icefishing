# How thick the ice gets on the lakes above Duluth, from 30 winters of weather at the Duluth airport.
#   curl -O https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/USW00014913.csv
#   python3 tools/ice.py USW00014913.csv
# Inches of ice are 0.6 times the square root of the freezing degree days (F) since the lake froze. The Army
# Corps of Engineers gives 0.5 to 0.7 for a lake with snow on it. A lake is taken to freeze once the air has
# averaged under a line for some days, and deeper water takes more days. The first line lands on Nov 17, which
# matches the dates that people on Caribou Lake, near Pike Lake, have kept since 1968. The other two are guesses.
import csv, datetime as D, math, sys
day = {}
for r in csv.DictReader(open(sys.argv[1])):
    if r['ELEMENT'] in ('TMAX', 'TMIN') and not r['Q_FLAG'] and r['DATE'] >= '19950901': day.setdefault(r['DATE'], {})[r['ELEMENT']] = int(r['DATA_VALUE']) * 0.18 + 32
mean = {k: sum(v.values()) / 2 for k, v in day.items() if len(v) == 2}
at = lambda d: mean.get(d.strftime('%Y%m%d'))
def part(v, p): v = sorted(v); return v[round((len(v) - 1) * p)]
for lake, days, line in (('Rice', 8, 29), ('Fish', 14, 27), ('Pike', 18, 26)):
    froze, inches = [], {(12, 23): [], (1, 15): [], (2, 13): [], (3, 13): []}
    for y in range(1996, 2026):
        d = D.date(y, 10, 20)
        while True:
            w = [t for i in range(days) if (t := at(d - D.timedelta(i))) is not None]
            if len(w) > days * 0.7 and sum(w) / len(w) < line: break
            d += D.timedelta(1)
        froze.append((d - D.date(y, 11, 1)).days); cold = 0
        if d > D.date(y, 12, 23): inches[12, 23].append(0)
        while d <= D.date(y + 1, 3, 13):
            if (d.month, d.day) in inches: inches[d.month, d.day].append(0.6 * math.sqrt(cold))
            if (t := at(d)) is not None: cold = max(0, cold + 32 - t)
            d += D.timedelta(1)
    print(lake, 'freezes about', (D.date(2025, 11, 1) + D.timedelta(part(froze, 0.5))).strftime('%b %d'))
    for (m, n), v in inches.items(): print(f'  {m}/{n}: usually {part(v, 0.5):.0f} inches, {part(v, 0.1):.0f} to {part(v, 0.9):.0f} in most winters')
