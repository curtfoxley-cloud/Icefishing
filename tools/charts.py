# Draws src/data/charts.js: true outlines of the game's lakes, from the US Geological
# Survey's National Hydrography Dataset (public domain). Run it only to change a chart.
#   pip install pyshp shapely
#   Get NHD_H_<number>_HU8_Shape.zip for each `hu` below from
#   https://prd-tnm.s3.amazonaws.com/StagedProducts/Hydrography/NHD/HU8/Shape/ and unzip each into a folder named for its number
#   python3 tools/charts.py <the folder that holds them all>
# `also` adds more waterbodies: a list of names, or an area in square km that takes in everything bigger.
# Town, bay and island positions come from the US Board on Geographic Names. The landings come from the Minnesota DNR's list of public accesses. The dams are where the Beaver River
# leaves each reservoir. Superior's spots are where NOAA's BlueTopo survey has the depth the game gives them, within
# about 2 feet, below the low water level of 601.1 feet. Gull Narrows is a fishing guide's GPS point. Spots on the
# other lakes sit where the DNR's lake depth survey (water_lake_bathymetry, digitized from its 1944 to 1994 maps) has
# their depth, near the place in their name. Lake of the Woods and Upper Red are not in that survey.
# Lake of the Woods spots sit on printed depths of NOAA chart 14999 (14th edition, 1990). Upper Red
# has no state survey: its spots go by a map app and by Red Lake Nation's own depth map, which stops at the edge of its water.
# Rice Lake uses the state's newer GPS survey for depth, and the 1955 map for where the dead trees stand. `edge` is a line on the lake: anglers with a state license
# stay east of it (dnr.state.mn.us/regulations/fishing/redlake.html).
# `isles` are islands too small for that dataset: [longitude, latitude, metres across]. Rock Island is measured off the
# state's 1954 sounding map of Gull Lake, B-105, where it is a circle on the north end of Rock Reef.
import json, math, os, sys
import shapefile, shapely
from shapely.geometry import Point, box, shape

ROOT = sys.argv[1]
W, H = 599, 640            # the same frame as the Minnesota map
LAKES = {
    'fish': dict(hu='04010202', name='Fish Lake Reservoir', pad=(-92.334, 46.906, -92.177, 46.972), fine=0.00012, mile=1, at=(30, 470),
        marks=[('dam', 'Dam and landing', -92.2783, 46.9566, 'left'), ('landing', 'South landing', -92.3093, 46.9405, 'up')],
        words=[('East Bay', -92.194, 46.951)],
        spots=dict(bay=(-92.3222, 46.9311, 'right'), stumps=(-92.2075, 46.9413, 'down'), point=(-92.2671, 46.9450), hump=(-92.2737, 46.9504), river=(-92.2602, 46.9610, 'right'), dam=(-92.2632, 46.9597, 'top'))),
    'rice': dict(hu='04010202', name='Wild Rice Lake Reservoir', pad=(-92.211, 46.8705, -92.157, 46.9155), fine=0.00012, mile=0.5, at=(30, 600),
        marks=[('dam', 'Dam and landing', -92.1630, 46.9096, 'up')], words=[],
        spots=dict(ricebed=(-92.1930, 46.9053, 'down'), cabbage=(-92.1655, 46.8920, 'left'), flat=(-92.1860, 46.9065), stumps=(-92.1890, 46.8772), channel=(-92.1800, 46.8980))),
    'pike': dict(hu='04010201', name='Pike Lake', pad=(-92.3245, 46.8575, -92.2785, 46.8775), fine=0.00006, mile=0.5, at=(30, 500),
        marks=[('landing', 'Public landing', -92.2826, 46.8654, 'down')], words=[],
        spots=dict(weeds=(-92.2873, 46.8716), point=(-92.2960, 46.8668, 'down'), drop=(-92.2856, 46.8672, 'up'), shelf=(-92.3150, 46.8660, 'down'), basin=(-92.3011, 46.8672, 'up'))),
    'superior': dict(hu='04010201', name='Lake Superior', also=[], pad=(-92.235, 46.655, -91.885, 46.875), fine=0.0005, mile=4, at=(40, 90),
        marks=[('dam', 'Lift Bridge', -92.0930, 46.7790, 'left')],
        words=[('DULUTH', -92.150, 46.800), ('SUPERIOR, WIS.', -92.135, 46.688), ('Wisconsin Point', -91.955, 46.704), ('St. Louis Bay', -92.178, 46.757), ('North Shore', -92.050, 46.860)],
        spots=dict(harbor=(-92.0892, 46.7580), canal=(-92.0870, 46.7830), point=(-92.0493, 46.7433), clay=(-91.9961, 46.7234, 'left'), ledge=(-92.0300, 46.8180), open=(-91.9111, 46.7783, 'down'))),
    'lotw': dict(hu='09030009', name='Lake of the Woods', also=20, pad=(-95.39, 48.80, -94.565, 49.385), fine=0.0012, least=4e-5, mile=10, at=(30, 600),
        marks=[('town', 'Warroad', -95.3144, 48.9053, 'down'), ('town', 'Wheelers Point', -94.6977, 48.8378, 'down')],
        words=[('Northwest Angle', -95.09, 49.285), ('Buffalo Bay', -95.20, 49.115)],
        spots=dict(weeds=(-95.3025, 48.9358, 'up'), reef=(-94.8650, 49.1551, 'down'), mud=(-94.7292, 48.9234, 'up'), deep=(-94.8729, 48.9709, 'up'), **{'break': (-95.1141, 48.9350, 'down')})),
    'minnetonka': dict(hu='07010206', name='Lake Minnetonka', also=['Saint Albans Bay', 'Grays Bay', 'Black Lake', 'Seton Lake', 'Tanager Lake', 'Forest Lake', 'Libbs Lake'], pad=(-93.715, 44.875, -93.475, 44.985), fine=0.00015, mile=2, at=(30, 600),
        marks=[('town', 'Wayzata', -93.5066, 44.9741, 'up'), ('town', 'Mound', -93.6661, 44.9366, 'up')],
        words=[('Big Island', -93.566, 44.929), ('Upper Lake', -93.650, 44.894)],
        spots=dict(grays=(-93.4921, 44.9538, 'down'), excelsior=(-93.5640, 44.9071, 'up'), albans=(-93.5516, 44.9072, 'down'), wayzata=(-93.5115, 44.9632, 'left'), crystal=(-93.6005, 44.9485, 'up'))),
    'leech': dict(hu='07010102', name='Leech Lake', pad=(-94.685, 47.025, -94.195, 47.325), fine=0.0006, least=3e-6, mile=4, at=(30, 600),
        marks=[('town', 'Walker', -94.5872, 47.1013, 'down'), ('dam', 'Federal Dam', -94.2200, 47.2480, 'up')],
        words=[('Sucker Bay', -94.430, 47.245), ('Bear Island', -94.290, 47.108), ('Ottertail Point', -94.425, 47.200)],
        spots=dict(boy=(-94.2553, 47.1764, 'down'), goose=(-94.4826, 47.1825, 'down'), edge=(-94.3831, 47.1427, 'down'), hump=(-94.5868, 47.1097, 'right'), walker=(-94.5895, 47.1232, 'up'))),
    'red': dict(hu='09020302', name='Upper Red Lake', also=['Lower Red Lake'], pad=(-94.91, 47.98, -94.43, 48.28), fine=0.0006, mile=5, at=(30, 600),
        marks=[('town', 'Waskish', -94.5125, 48.1614, 'right')],
        words=[('Red Lake Nation', -94.810, 48.150), ('Lower Red Lake', -94.835, 48.012)],
        edge=-94.72, spots=dict(reeds=(-94.5821, 48.1042, 'down'), river=(-94.5358, 48.1663, 'left'), first=(-94.5600, 48.1257, 'up'), rocks=(-94.6850, 48.1880, 'right'), flat=(-94.7000, 48.1250, 'down'))),
    'vermilion': dict(hu='09030002', name='Vermilion Lake', pad=(-92.685, 47.775, -92.155, 47.975), fine=0.0003, least=2e-6, mile=4, at=(30, 600),
        marks=[('town', 'Tower', -92.2746, 47.8055, 'down')],
        words=[('Wakemup Bay', -92.600, 47.890), ('Frazer Bay', -92.490, 47.862)],
        spots=dict(pike=(-92.3200, 47.8110, 'left'), narrows=(-92.4710, 47.9112, 'right'), island=(-92.6077, 47.9194, 'up'), big=(-92.3031, 47.8642, 'left'), trench=(-92.2450, 47.8587, 'down'))),
    'gull': dict(hu='07010106', name='Gull Lake', pad=(-94.425, 46.380, -94.290, 46.517), fine=0.0002, mile=1, at=(30, 600), isles=[(-94.3339, 46.47081, 64)],
        marks=[('dam', 'Dam', -94.3540, 46.4120, 'right')],
        words=[('Hole-in-the-Day Bay', -94.318, 46.480), ('Rocky Point', -94.363, 46.4676)],
        spots=dict(wilson=(-94.4005, 46.4082, 'up'), narrows=(-94.34542, 46.51067, 'left'), steamboat=(-94.3564, 46.3912, 'right'), hump=(-94.3339, 46.4718, 'right'), basin=(-94.3480, 46.4549, 'right'))),
    'millelacs': dict(hu='07010207', name='Mille Lacs Lake', pad=(-93.845, 46.095, -93.445, 46.380), fine=0.0004, least=1e-6, mile=4, at=(30, 610),
        marks=[('town', 'Garrison', -93.8269, 46.2944, 'right'), ('town', 'Isle', -93.4708, 46.1380, 'left')],
        words=[('Vineland Bay', -93.715, 46.165), ('Malmo Bay', -93.565, 46.333)],
        spots=dict(wahkon=(-93.5360, 46.1320, 'left'), garrison=(-93.8139, 46.2797, 'right'), main=(-93.7855, 46.2156, 'right'), gravel=(-93.5805, 46.2329, 'down'), flat=(-93.7465, 46.3009, 'up'), hole=(-93.6835, 46.2380, 'left'))),
    'winnie': dict(hu='07010101', name='Lake Winnibigoshish', pad=(-94.340, 47.335, -94.035, 47.530), fine=0.0004, mile=2, at=(400, 600),
        marks=[('town', 'Bena', -94.2072, 47.3408, 'left'), ('dam', 'Dam', -94.0500, 47.4300, 'left')],
        words=[],
        spots=dict(mallard=(-94.2500, 47.5030, 'right'), ravens=(-94.2679, 47.4543, 'right'), timber=(-94.0930, 47.4547, 'up'), moses=(-94.2463, 47.3915, 'right'), center=(-94.1895, 47.4048, 'up'), hole=(-94.2487, 47.3817, 'down'))),
}
def table(hu, kind):
    r = shapefile.Reader(os.path.join(ROOT, hu, 'Shape', kind)); names = [f[0].lower() for f in r.fields[1:]]
    return r, [dict(zip(names, rec)) for rec in r.iterRecords()]
def clean(r, i, pad): return shapely.clip_by_rect(shape(r.shape(i).__geo_interface__), *pad).buffer(0)
def hits(a, b): return a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]
out = {}
for id, L in LAKES.items():
    r, rows = table(L['hu'], 'NHDWaterbody'); pad = L['pad']
    i = max((i for i, d in enumerate(rows) if d['gnis_name'] == L['name']), key=lambda i: rows[i]['areasqkm']); water = clean(r, i, pad); acres = round(rows[i]['areasqkm'] * 247.105)
    if 'also' in L:   # fill the frame first, so no water is cut off short of its edge
        mx, my = (pad[0] + pad[2]) / 2, (pad[1] + pad[3]) / 2; c = math.cos(math.radians(my)); tall = max(pad[3] - pad[1], (pad[2] - pad[0]) * c * H / W); wide = tall * W / H / c
        pad = (mx - wide / 2, my - tall / 2, mx + wide / 2, my + tall / 2); a = L['also']
        water = shapely.union_all([clean(r, i, pad).buffer(1e-5) for i, d in enumerate(rows) if (d['gnis_name'] in (L['name'], *a) if isinstance(a, list) else d['areasqkm'] > a) and hits(r.shape(i).bbox, pad)])
    if id == 'superior':
        q, more = table(L['hu'], 'NHDArea'); water = shapely.union_all([water] + [clean(q, i, pad) for i, d in enumerate(more) if d['ftype'] == 460 and d['areasqkm'] > 20])   # the estuary
    c = math.cos(math.radians((pad[1] + pad[3]) / 2)); k = min(W / ((pad[2] - pad[0]) * c), H / (pad[3] - pad[1])); ox = (W - (pad[2] - pad[0]) * c * k) / 2; oy = (H - (pad[3] - pad[1]) * k) / 2
    put = lambda x, y: (round(ox + (x - pad[0]) * c * k), round(oy + (pad[3] - y) * k))
    for s, p in L['spots'].items():
        assert water.distance(Point(p[:2])) < 0.0003, f'{id} {s} is on land'
    d = ''; lines = 0
    for g in shapely.get_parts(water.simplify(L['fine'])):
        if g.geom_type != 'Polygon' or g.area < 4e-7: continue
        for ring in [g.exterior, *g.interiors]:
            if shapely.Polygon(ring).area < L.get('least', 6e-8 * (40 if id == 'superior' else 1)): continue
            pts = [put(*p) for p in ring.coords[:-1]]; pts = [p for n, p in enumerate(pts) if p != pts[n - 1]]
            if len(pts) > 2: d += 'M' + 'L'.join(f'{x} {y}' for x, y in pts) + 'Z'; lines += len(pts)
    for x, y, wide in L.get('isles', []):          # not quite round, to a tenth of a point
        X, Y, r = ox + (x - pad[0]) * c * k, oy + (pad[3] - y) * k, wide / 2 / 111320 * k
        d += 'M' + 'L'.join('%.1f %.1f' % (X + r * (1 + 0.14 * math.sin(3 * n * math.pi / 5)) * math.cos(n * math.pi / 5), Y + r * (1 + 0.14 * math.sin(3 * n * math.pi / 5)) * math.sin(n * math.pi / 5)) for n in range(10)) + 'Z'
    rule = {}
    if 'edge' in L: b = max(shapely.get_parts(water.intersection(shapely.LineString([(L['edge'], pad[1]), (L['edge'], pad[3])]))), key=lambda g: g.bounds[3]).bounds; rule = dict(edge=[*put(b[0], b[3]), *put(b[0], b[1])])
    out[id] = dict(water=d, **rule, mile=[L['mile'], round(k * L['mile'] / 69.05), *L['at']], marks=[[kind, name, *put(x, y), side] for kind, name, x, y, side in L['marks']], words=[[w, *put(x, y)] for w, x, y in L['words']], spots={s: [*put(*p[:2]), *p[2:]] for s, p in L['spots'].items()})
    print(id, acres, 'acres', lines, 'points', file=sys.stderr)
with open(os.path.join(os.path.dirname(__file__), '../src/data/charts.js'), 'w') as f:
    f.write("""// True outlines of the four waters around Duluth, north up, drawn by tools/charts.py from US Geological
// Survey data. Each is in a 599 by 640 frame, the same as the Minnesota map. Don't edit it by hand.
// water   the outline. Islands are holes in it        mile    [miles, how long that is, x, y] for the scale bar
// marks   landings, dams and towns                     words   names of places
// spots   where each spot is, and which side its name goes                edge    a line anglers stay east of
export const CHARTS = {
""" + ',\n'.join(f"  {k}: {json.dumps(v)}" for k, v in out.items()) + '\n};\n')
