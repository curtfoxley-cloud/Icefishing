# Draws src/data/charts.js: true outlines of the four waters around Duluth, from the US Geological
# Survey's National Hydrography Dataset (public domain). Run it only to change a chart.
#   pip install pyshp shapely
#   Get NHD_H_04010201 and NHD_H_04010202 (HU8, Shape) from
#   https://prd-tnm.s3.amazonaws.com/StagedProducts/Hydrography/NHD/HU8/Shape/ and unzip each into its own folder
#   python3 tools/charts.py <folder with 04010201/ and 04010202/>
# The landings come from the Minnesota DNR's list of public accesses. The dams are where the Beaver River
# leaves each reservoir. The game's spots are placed by hand to suit their names and depths.
import json, math, os, sys
import shapefile, shapely
from shapely.geometry import Point, box, shape

ROOT = sys.argv[1]
W, H = 599, 640            # the same frame as the Minnesota map
LAKES = {
    'fish': dict(hu='04010202', name='Fish Lake Reservoir', pad=(-92.334, 46.906, -92.177, 46.972), fine=0.00012, mile=1, at=(30, 470),
        marks=[('dam', 'Dam and north landing', -92.2783, 46.9566, 'up'), ('landing', 'South landing', -92.3093, 46.9405, 'up')],
        words=[('East Bay', -92.208, 46.937)],
        spots=dict(bay=(-92.3225, 46.9315, 'up'), stumps=(-92.2915, 46.9325, 'down'), point=(-92.2695, 46.9425), hump=(-92.2800, 46.9485), river=(-92.2690, 46.9345), dam=(-92.2745, 46.9545))),
    'rice': dict(hu='04010202', name='Wild Rice Lake Reservoir', pad=(-92.211, 46.8705, -92.157, 46.9155), fine=0.00012, mile=0.5, at=(30, 600),
        marks=[('dam', 'Dam and landing', -92.1630, 46.9096, 'up')], words=[],
        spots=dict(ricebed=(-92.1945, 46.9050), cabbage=(-92.1690, 46.8950), flat=(-92.1780, 46.9030), stumps=(-92.1900, 46.8795), channel=(-92.1840, 46.8925))),
    'pike': dict(hu='04010201', name='Pike Lake', pad=(-92.3245, 46.8575, -92.2785, 46.8775), fine=0.00006, mile=0.5, at=(30, 500),
        marks=[('landing', 'Public landing', -92.2826, 46.8654, 'down')], words=[],
        spots=dict(weeds=(-92.2865, 46.8712), point=(-92.2958, 46.8664, 'down'), drop=(-92.2885, 46.8672, 'up'), shelf=(-92.3150, 46.8658, 'down'), basin=(-92.3045, 46.8672, 'up'))),
    'superior': dict(hu='04010201', name='Lake Superior', pad=(-92.235, 46.655, -91.885, 46.875), fine=0.0005, mile=4, at=(40, 90),
        marks=[('dam', 'Lift Bridge', -92.0930, 46.7790, 'left')],
        words=[('DULUTH', -92.150, 46.800), ('SUPERIOR, WIS.', -92.135, 46.688), ('Minnesota Point', -92.013, 46.738), ('Wisconsin Point', -91.955, 46.704), ('St. Louis Bay', -92.178, 46.757), ('North Shore', -92.050, 46.860)],
        spots=dict(harbor=(-92.0915, 46.7690), canal=(-92.0800, 46.7830), lester=(-91.9960, 46.8290), clay=(-91.9700, 46.8130), ledge=(-91.9300, 46.8420), open=(-91.9400, 46.7700, 'down'))),
}
def table(hu, kind):
    r = shapefile.Reader(os.path.join(ROOT, hu, 'Shape', kind)); names = [f[0].lower() for f in r.fields[1:]]
    return r, [dict(zip(names, rec)) for rec in r.iterRecords()]
def clean(r, i, pad): return shapely.clip_by_rect(shape(r.shape(i).__geo_interface__), *pad).buffer(0)
out = {}
for id, L in LAKES.items():
    r, rows = table(L['hu'], 'NHDWaterbody'); pad = L['pad']
    i = max((i for i, d in enumerate(rows) if d['gnis_name'] == L['name']), key=lambda i: rows[i]['areasqkm']); water = clean(r, i, pad); acres = round(rows[i]['areasqkm'] * 247.105)
    if id == 'superior':
        q, more = table(L['hu'], 'NHDArea'); water = shapely.union_all([water] + [clean(q, i, pad) for i, d in enumerate(more) if d['ftype'] == 460 and d['areasqkm'] > 20])   # the estuary
    c = math.cos(math.radians((pad[1] + pad[3]) / 2)); k = min(W / ((pad[2] - pad[0]) * c), H / (pad[3] - pad[1])); ox = (W - (pad[2] - pad[0]) * c * k) / 2; oy = (H - (pad[3] - pad[1]) * k) / 2
    put = lambda x, y: (round(ox + (x - pad[0]) * c * k), round(oy + (pad[3] - y) * k))
    for s, p in L['spots'].items():
        assert water.contains(Point(p[:2])), f'{id} {s} is on land'
    d = ''; lines = 0
    for g in shapely.get_parts(water.simplify(L['fine'])):
        if g.geom_type != 'Polygon' or g.area < 4e-7: continue
        for ring in [g.exterior, *g.interiors]:
            if shapely.Polygon(ring).area < 6e-8 * (40 if id == 'superior' else 1): continue
            pts = [put(*p) for p in ring.coords[:-1]]; pts = [p for n, p in enumerate(pts) if p != pts[n - 1]]
            if len(pts) > 2: d += 'M' + 'L'.join(f'{x} {y}' for x, y in pts) + 'Z'; lines += len(pts)
    out[id] = dict(water=d, mile=[L['mile'], round(k * L['mile'] / 69.05), *L['at']], marks=[[kind, name, *put(x, y), side] for kind, name, x, y, side in L['marks']], words=[[w, *put(x, y)] for w, x, y in L['words']], spots={s: [*put(*p[:2]), *p[2:]] for s, p in L['spots'].items()})
    print(id, acres, 'acres', lines, 'points', file=sys.stderr)
with open(os.path.join(os.path.dirname(__file__), '../src/data/charts.js'), 'w') as f:
    f.write("""// True outlines of the four waters around Duluth, north up, drawn by tools/charts.py from US Geological
// Survey data. Each is in a 599 by 640 frame, the same as the Minnesota map. Don't edit it by hand.
// water   the outline. Islands are holes in it        mile    [miles, how long that is, x, y] for the scale bar
// marks   landings and dams                           words   names of places
// spots   where each spot is, more or less, and which side its name goes: the shore is real, the spots are the game's
export const CHARTS = {
""" + ',\n'.join(f"  {k}: {json.dumps(v)}" for k, v in out.items()) + '\n};\n')
