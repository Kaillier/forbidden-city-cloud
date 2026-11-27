"""Build the atlas's ODbL side-court data locally. Requires Python 3.10+, Shapely 2 and Node.js.

Usage: python scripts/extract-precincts.py palace.json osm-source.json
Input snapshot: github.com/binbin52010/forbidden-city-3d/tree/2dc3ac6/public/data
Architectural profiles: the local watsonbkeel/forbidden-city-3d checkout (MIT).
"""
import argparse
import bisect
import json
import math
import random
import subprocess
from collections import defaultdict
from pathlib import Path

from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://github.com/binbin52010/forbidden-city-3d/blob/2dc3ac6b9598935d9097a11b5ee9891ee199eee8/public/data/"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("palace", type=Path)
parser.add_argument("osm", type=Path)
parser.add_argument("--reference", type=Path, default=ROOT / "forbidden-city-3d")
parser.add_argument("--output", type=Path, default=ROOT / "main/atlas3d/src/precincts.json")
args = parser.parse_args()
scene = json.loads(args.palace.read_text())
raw = json.loads(args.osm.read_text())
buildings = scene["buildings"]
by_name = {b["name"]: b for b in buildings}
ways = {w["id"]: w for w in raw["ways"]}
nodes = {n["id"]: n for n in raw["nodes"]}

# Untwist the shared south–north axis. The gallery's existing schematic model has
# different distances between halls. Match those on the axis; away from the axis
# match the palace walls with one linear scale, so the small courtyards keep their shape.
south, north = (by_name[n]["center"] for n in ["午门", "神武门"])
yaw = math.atan2(south[0] - north[0], south[1] - north[1])
co, si = math.cos(yaw), math.sin(yaw)
def untwist(x, z):
    return x * co - z * si, x * si + z * co
def interpolate(t, xs, ys):
    i = max(0, min(len(xs) - 2, bisect.bisect_right(xs, t) - 1))
    return ys[i] + (t - xs[i]) * (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])
anchors = [(untwist(*by_name[name]["center"])[1], target) for name, target in
           [("神武门",-452),("钦安殿",-414),("坤宁门",-376),("坤宁宫",-334),("交泰殿",-286),
            ("乾清宫",-238),("乾清门",-168),("保和殿",-64),("中和殿",4),("太和殿",76),
            ("太和门",282),("午门",418)]]
# OSM's central Jinshui bridge crosses the river at z ≈ 368 in the source frame.
anchors.append((368,371.52))
axis_z, model_z = zip(*sorted(anchors))
def gallery_point(u,v):
    lateral = min(1,max(0,(abs(u)-26)/42))
    lateral = lateral*lateral*(3-2*lateral)
    perimeter_z = -452 + (v+515) * 900/965
    return [round(u*.924,2),round((1-lateral)*interpolate(v,axis_z,model_z)+lateral*perimeter_z,2)]
def project(x,z):
    return gallery_point(*untwist(x,z))
def building_plan(building):
    if building["kind"]=="wall":
        return clean_polygon([project(*point) for point in building["footprint"]])
    # Register a building at its mapped centre, applying the local north/south
    # scale to its whole plan. The district warp must not bend a straight eave.
    u,v=untwist(*building["center"])
    cx,cz=gallery_point(u,v)
    scale=(gallery_point(u,v+4)[1]-gallery_point(u,v-4)[1])/8
    points=[untwist(*point) for point in building["footprint"]]
    return clean_polygon([(cx+(x-u)*.924,cz+(z-v)*scale) for x,z in points])

origin_lon, origin_lat = scene["metadata"]["origin"]
lat = math.radians(origin_lat)
ellipsoid = 1 - .00669437999014 * math.sin(lat)**2
dx = math.radians(1)*6378137*math.cos(lat)/math.sqrt(ellipsoid)
dz = math.radians(1)*6378137*(1-.00669437999014)/ellipsoid**1.5
def project_node(node):
    return project((node["lon"]-origin_lon)*dx,(origin_lat-node["lat"])*dz)
xy = {nid: project_node(n) for nid,n in nodes.items()}

def polygons(shape):
    if shape.is_empty: return []
    if shape.geom_type == "Polygon": return [shape]
    return [p for group in getattr(shape,"geoms",[]) for p in polygons(group)]
def lines(shape):
    if shape.is_empty: return []
    if shape.geom_type == "LineString": return [shape]
    return [line for g in getattr(shape,"geoms",[]) for line in lines(g)]
def coords(seq):
    return [[round(x,2),round(z,2)] for x,z in seq]
def ring(polygon):
    return coords(list(polygon.exterior.coords)[:-1])
def inner_rings(poly):
    return [coords(list(h.coords)[:-1]) for h in poly.interiors]
def clean_polygon(points):
    p = Polygon(points)
    return p if p.is_valid else p.buffer(0)

# These models and their walk routes remain the hand-built centrepiece. Outer
# wall, corner and city-gate modules are supplied separately by the city model.
protected = unary_union([
    box(-66,-108,66,174), box(-31,270,31,295), box(-34,-176,34,-158),
    box(-33,-255,33,-217),box(-16,-298,16,-274),box(-35,-351,35,-317),
    box(-98,-445,98,-377),box(-92,397,92,487),box(-44,-468,44,-436),
    box(-16,-383,16,-369)
])
bounds = box(-344,-447,344,444)
# The centre already has modelled paving, stairs, bridges and the Imperial
# Garden. Leave its floor to that scene instead of warping measured east/west
# paths to connect two models with unequal distances between the halls.
side_ground = bounds.difference(box(-63,-450,63,447))
omitted = {"城墙","太和殿","中和殿","保和殿","午门","神武门","东华门","西华门",
           "太和门","乾清门","乾清宫","交泰殿","坤宁宫","坤宁门","钦安殿","万春亭","千秋亭","澄瑞亭","浮碧亭"}
profiles = {}
for zone in (args.reference/"data/zones").glob("*.json"):
    for item in json.loads(zone.read_text()).get("items", []):
        if item.get("name") and item["kind"] in ("hall","gate") and not item.get("source")=="estimated":
            profiles[item["name"]] = item
# Reuse the two upstream documentary/provisional models. Their OSM way is the
# masonry and approach plan; its long dimension is not the roof-ridge direction.
axis_items=json.loads((args.reference/"data/zones/axis-courts.json").read_text())["items"]
gate_items=[v for v in axis_items if v.get("gateProfile") in ("zhaode","zhendu")]
profile_reader="""
import {readFileSync} from "node:fs";
const gates={};
for(const item of JSON.parse(readFileSync(0,"utf8"))){
  const id=item.gateProfile, file=id==="zhendu"?"ZhenduGateProfile.js":"ZhaodeGateProfile.js";
  const module=await import("./src/scene/palace/special/"+file);
  const g=module[id+"GateGeometry"](item);
  gates[item.name]={width:g.building.width,depth:g.building.depth,columns:g.building.columnXs,
    columnDepth:g.building.columnZs,columnHeight:g.building.columnH,deck:g.platform.topY,
    deckDepth:g.platform.depth,roofWidth:g.roof.width+2*g.roof.overhang,
    roofDepth:g.roof.depth+2*g.roof.overhang,ridge:g.roof.ridgeWorldY,
    coreWidth:g.core.width,front:-g.core.frontZ,rear:-g.core.rearZ,
    opening:g.portals[0].clearWidth,doorHeight:g.portals[0].doorHeight};
}
process.stdout.write(JSON.stringify(gates));
"""
gate_profiles=json.loads(subprocess.run(["node","--input-type=module","-e",profile_reader],cwd=args.reference,
    input=json.dumps(gate_items),text=True,check=True,capture_output=True).stdout)
def side_gate(poly,name):
    profile=gate_profiles[name]
    points=list(poly.exterior.coords)
    edges=[(q[0]-p[0],q[1]-p[1]) for p,q in zip(points,points[1:])]
    angle=math.atan2(sum(math.hypot(x,z)*math.sin(4*math.atan2(z,x)) for x,z in edges),
                     sum(math.hypot(x,z)*math.cos(4*math.atan2(z,x)) for x,z in edges))/4
    aligned=affinity.rotate(poly,-angle,origin=(0,0),use_radians=True)
    x0,z0,x1,z1=aligned.bounds;mx,mz=(x0+x1)/2,(z0+z1)/2
    c,s=math.cos(angle),math.sin(angle)
    part=[round(mx*c-mz*s,2),round(mx*s+mz*c,2),round(profile["roofWidth"],2),round(profile["roofDepth"],2),round(angle,4)]
    deck=profile["deck"];half_depth=profile["deckDepth"]/2
    def world_ring(shape):
        return ring(affinity.rotate(shape,angle,origin=(0,0),use_radians=True))
    deck_ring=world_ring(aligned.intersection(box(x0-1,mz-half_depth,x1+1,mz+half_depth)))
    treads=[]
    for inner,outer in [(mz-half_depth,z0),(mz+half_depth,z1)]:
        count=math.ceil(abs(inner-outer)/1.0)
        for i in range(count):
            a=outer+(inner-outer)*i/count;b=outer+(inner-outer)*(i+1)/count
            for piece in polygons(aligned.intersection(box(x0-1,min(a,b),x1+1,max(a,b)))):
                treads.append({"ring":world_ring(piece),"top":round(.38+(deck-.38)*(i+1)/count,3)})
    return part,dict(profile,deckRing=deck_ring,treads=treads)

roof_names = {"gabled":"gable","hipped":"hip","half-hipped":"xieshan","pyramidal":"pyramid","flat":"flat",
              "luding":"flatHip","wudian":"hip","yingshan":"gable","cuanjian":"pyramid","pavilion":"pyramid"}
def decompose(poly):
    # Partition stepped/T-shaped outlines at real wall returns. Choose a split
    # that removes empty envelope area, preferring a small number of broad roofs.
    pending=[poly]; result=[]
    while pending:
        p=pending.pop()
        x0,z0,x1,z1=p.bounds
        slack=(x1-x0)*(z1-z0)-p.area
        best_score=0; best=None
        if slack>max(3,p.area*.11) and len(result)+len(pending)<7:
            for axis in [0,1]:
                low,high=(x0,x1) if axis==0 else (z0,z1)
                marks=sorted({round(v[axis]*2)/2 for v in p.exterior.coords if low+1.8<v[axis]<high-1.8})
                for mark in marks:
                    cut=box(x0-1,z0-1,mark,z1+1) if axis==0 else box(x0-1,z0-1,x1+1,mark)
                    split=polygons(p.intersection(cut))+polygons(p.difference(cut))
                    if len(split)<2 or min(q.area for q in split)<3:continue
                    excess=sum(q.envelope.area-q.area for q in split)
                    score=slack-excess-2*(len(split)-1)
                    if score>best_score and score>slack*.30: best_score,best=score,split
        if best:pending.extend(best)
        else:result.append(p)
    return result
def roof_parts(poly,name):
    points=list(poly.exterior.coords)
    vecs=[(x2-x1,z2-z1) for (x1,z1),(x2,z2) in zip(points,points[1:])]
    a=math.atan2(sum(math.hypot(x,z)*math.sin(4*math.atan2(z,x)) for x,z in vecs),
                 sum(math.hypot(x,z)*math.cos(4*math.atan2(z,x)) for x,z in vecs))/4
    unrotated=affinity.rotate(poly,-a,origin=(0,0),use_radians=True)
    shapes=decompose(unrotated)
    if name in ("文华殿","武英殿"):
        # These two OSM ways each trace front and rear transverse halls joined
        # by a narrow north–south passage. Use the waist of the actual outline.
        x0,z0,x1,z1=unrotated.bounds
        breaks=sorted({round(z,2) for x,z in unrotated.exterior.coords})
        narrow=[]
        for a0,a1 in zip(breaks,breaks[1:]):
            y=(a0+a1)/2
            cut=unrotated.intersection(LineString([(x0-1,y),(x1+1,y)]))
            if z0+(z1-z0)*.2<y<z1-(z1-z0)*.2 and cut.length<(x1-x0)*.54:narrow.append((a0,a1))
        if narrow:
            joints=[z0-1,min(p[0] for p in narrow),max(p[1] for p in narrow),z1+1]
            shapes=[q for low,high in zip(joints,joints[1:]) for q in polygons(unrotated.intersection(box(x0-1,low,x1+1,high))) if q.area>2]
            # Tiny surveying offsets at a joint can leave a sliver touching
            # the other hall. Recover the connecting passage's actual width
            # from its middle section rather than the sliver's enclosing box.
            if len(shapes)==3:
                left,_,right,_=unrotated.intersection(LineString([(x0-1,(joints[1]+joints[2])/2),
                                                                   (x1+1,(joints[1]+joints[2])/2)])).bounds
                shapes[1]=shapes[1].intersection(box(left-.12,joints[1],right+.12,joints[2]))
    result=[]
    for shape in shapes:
        x0,z0,x1,z1=shape.bounds
        x,z=(x0+x1)/2,(z0+z1)/2
        w,d=x1-x0,z1-z0
        if min(w,d)<.25:continue
        b=a
        if d>w:w,d=d,w;b+=math.pi/2
        result.append([round(x*math.cos(a)-z*math.sin(a),2),round(x*math.sin(a)+z*math.cos(a),2),
                       round(w,2),round(d,2),round(b,4)])
    return result
output=[]
for b in buildings:
    if not b["id"].startswith("osm-way-") or b["name"] in omitted or b["zone"]=="城垣" or b["kind"] in ("platform","tower"):continue
    oid=int(b["id"].split("-")[-1]); tags=ways[oid]["tags"]
    place=b["name"]; poly=building_plan(b)
    if not bounds.covers(poly.representative_point()) or poly.is_empty:continue
    # Do not place another roof across an existing landmark or its stair approaches.
    if poly.intersection(protected).area>max(2,poly.area*.09):continue
    for p in polygons(poly.intersection(bounds)):
        p=p.simplify(.20,preserve_topology=True)
        if p.area<1.7:continue
        known=profiles.get(place,{})
        roof=known.get("roof",b["roofKind"]);roof=roof_names.get(roof,roof)
        kind=b["kind"]
        rise=max(.7,min(7,b["roofHeight"]))
        height=max(2.4,min(21,b["height"]-rise))
        if known.get("colH"):height=known["colH"]+known.get("ph",.9)
        name=tags.get("name:zh-Hans") or tags.get("name:zh") or tags.get("name") or ""
        parts=[] if kind=="wall" else roof_parts(p,place)
        raw_colour=tags.get("roof:colour","").lower()
        # Form and colour with no individual documentation are interpretive.
        gold=bool(known or name and kind in ("gate","pavilion") or raw_colour=="#fb994d")
        if raw_colour in ("grey","gray","darkgrey","lightgrey"):gold=False
        if name in ("文渊阁","宝蕴楼"):gold=False
        if name=="延禧宫" and known.get("structure")=="yanxi-ruin":roof="ruin";gold=False
        facade={"bays":known["bays"],"front":known.get("rot","south")} if known.get("bays") and kind=="building" and roof!="ruin" else {}
        body={}
        if kind in ("building","pavilion") and roof not in ("flat","ruin"):
            # OSM outlines are used as roof plans in this scene. Set the wall in
            # slightly to give the eaves physical depth, also around concave wings.
            short=min(p.bounds[2]-p.bounds[0],p.bounds[3]-p.bounds[1])
            inset=min(.72,max(.24,short*.095))
            skins=polygons(p.buffer(-inset,join_style="mitre"))
            body={"wallRings":[ring(r.simplify(.13,preserve_topology=True)) for r in skins if r.area>.5]}
            if not body["wallRings"]: body={}
        gate={}
        if place in gate_profiles:
            part,apron=side_gate(p,place);parts=[part]
            roof="xieshan";height=apron["deck"]+apron["columnHeight"]+.68
            rise=apron["ridge"]-height
            gate={"sideGate":apron}
        output.append(dict(id=oid,name=name,zone=b["zone"],kind=kind,ring=ring(p),height=round(height,2),
                           rise=round(rise,2),roof=roof,gold=gold,parts=parts,
                           **facade,**body,**gate,**({"double":True} if known.get("layers",1)>1 or b.get("doubleRoof") else {})))

# The four documented horizontal corridor segments stop at each gate platform.
# Subtract all existing mapped footprints, including the side walls and towers;
# the unsurveyed connectors are kept separate from the OSM ways and way count.
# One smaller OSM outline labelled literally "city_gate" sits entirely on
# Zhaode's south threshold. The dedicated assembly already represents that
# gate; preserve the way but do not put a second solid building across its door.
for gate in (b for b in output if "sideGate" in b):
    gate_polygon=Polygon(gate["ring"]).buffer(.03)
    for b in output:
        if b["name"]=="city_gate" and gate_polygon.covers(Polygon(b["ring"])):
            b["representedBy"]=gate["id"]
occupied=unary_union([Polygon(b["ring"]) for b in output])
gate_links=[]
for corridor in axis_items:
    join=corridor.get("gateJoin")
    if not join or join["gate"] not in gate_profiles:continue
    b=next(v for v in output if v["name"]==join["gate"])
    reference=profiles[b["name"]];cx,cz,*_=b["parts"][0]
    ends=[corridor["from"],corridor["to"]]
    far=max(ends,key=lambda p:abs(p[0]-reference["x"]))
    inner=abs(far[0])<abs(reference["x"])
    # The hand-built central gate body is 46 m wide, matching GATE.taihemen.
    end_x=math.copysign(23,cx) if inner else far[0]*cx/reference["x"]
    z=cz-(far[1]-reference["z"])*.93
    for segment in lines(LineString([(cx,z),(end_x,z)]).difference(occupied)):
        start,end=segment.coords[0][0],segment.coords[-1][0]
        if abs(end-start)<.85:continue
        gate_links.append({"gate":b["name"],"x":round((start+end)/2,2),"z":round(z,2),
                           "width":round(abs(end-start),2),"depth":4.0,"eave":5.6})

# Preserve OSM area ways as polygons, including courtyard holes. A route line
# stays a line; it is never replaced with a generic rectangular court.
surfaces=[]; paths=[]; canopy=[]; used=set()
def surface_kind(tags):
    if tags.get("highway") in ("pedestrian","footway") and tags.get("area")=="yes":return "court"
    if tags.get("natural")=="wood" or tags.get("landuse") in ("grass","forest") or tags.get("leisure")=="garden":return "garden"
    return None
def append_surface(geom,kind,oid,tags=None):
    tags=tags or {}
    woodland=tags.get("natural")=="wood" or tags.get("landuse")=="forest"
    for p in polygons(geom.intersection(side_ground)):
        p=p.simplify(.25,preserve_topology=True)
        if p.area>6:
            surfaces.append(dict(id=oid,kind=kind,ring=ring(p),holes=inner_rings(p),**({"woodland":True} if woodland else {})))
def way_line(w):
    return LineString([xy[n] for n in w["nodes"] if n in xy])
for rel in raw["relations"]:
    tags=rel["tags"]
    if tags.get("type")!="multipolygon":continue
    kind=surface_kind(tags | {"area":"yes"})
    if not kind:continue
    edges=defaultdict(list);members=[]
    for m in rel["members"]:
        if m["type"]=="way" and m["ref"] in ways:
            edges[m["role"] or "outer"].append(way_line(ways[m["ref"]]))
            members.append(m["ref"])
    exterior=unary_union(list(polygonize(edges["outer"])))
    if exterior.is_empty:continue
    holes=unary_union(list(polygonize(edges["inner"])))
    append_surface(exterior.difference(holes),kind,-rel["id"],tags);used.update(members)
for w in raw["ways"]:
    tags=w["tags"]; kind=surface_kind(tags); oid=w["id"]
    if oid in used or len(w["nodes"])<2:continue
    source_line=way_line(w)
    if kind and source_line.is_ring:append_surface(clean_polygon(source_line.coords),kind,oid,tags)
    elif tags.get("natural")=="tree_row":
        for line in lines(source_line.intersection(side_ground)):
            if line.length>4:canopy.append(coords(line.coords))
    elif tags.get("highway") in ("footway","path","pedestrian","service") and tags.get("area")!="yes":
        for line in lines(source_line.intersection(side_ground)):
            if line.length>2:
                paths.append(dict(id=oid,width=3.4 if tags["highway"]=="service" else 1.8,points=coords(line.simplify(.2).coords),
                                  **({"bridge":True} if tags.get("bridge")=="yes" else {})))
# The five-bridge reach uses one rigid registration, preserving the surveyed bow
# of the banks and the alignment of the bridge axes. The mesh and navigation
# share these sections, independent of the scale fitted to the main halls.
def south_point(u, v):
    return [round(u*.924, 2), round(-452 + (v+515)*900/965, 2)]
central_channel = {}
for i,area in enumerate(scene["waterAreas"]):
    if area.get("waterType")=="moat":continue
    oid=int(area["source"].split("/")[-1])
    p=clean_polygon([project(*v) for v in area["outer"]])
    # The five central crossing decks and their channel have explicit walking geometry.
    if oid==638204006:
        reach = Polygon([south_point(*untwist(*pt)) for pt in area["outer"]])
        sections = sorted({round(x,2) for x,_ in reach.exterior.coords})
        banks = []
        for x in sections:
            crossing = reach.intersection(LineString([(x, 250),(x, 420)]))
            banks.append([x, round(crossing.bounds[1],2), round(crossing.bounds[3],2)])
        crossings = []
        for way in ways.values():
            if way["tags"].get("bridge")!="yes" or way["tags"].get("name")!="内金水桥":continue
            line=[]
            for nid in way["nodes"]:
                n=nodes[nid]
                line.append(south_point(*untwist((n["lon"]-origin_lon)*dx,(origin_lat-n["lat"])*dz)))
            segment=LineString(line)
            if not segment.intersects(reach):continue
            mid=segment.interpolate(.5,normalized=True)
            crossings.append([way["id"],round(mid.x,2),round(mid.y,2),round(segment.length,2)])
        central_channel = {"id":oid,"banks":banks,"bridges":sorted(crossings,key=lambda b:b[1])}
        continue
    append_surface(p,"water",oid)
trees=[xy[n["id"]] for n in raw["nodes"] if n["tags"].get("natural")=="tree"
       and side_ground.contains(Point(*xy[n["id"]]))]
# Individual tree locations in a mapped wood are generally unknown. Sample
# canopy centres inside those wood polygons, excluding mapped pavements and roofs.
# Keep this illustrative cover separate from the point and tree-row survey data.
clearings=STRtree([Polygon(b["ring"]).buffer(1.5) for b in output]+
                  [Polygon(a["ring"],a["holes"]) for a in surfaces if a["kind"] in ("water","court")]+
                  [LineString(path["points"]).buffer(path["width"]*.5+.8) for path in paths]+
                  [LineString(row).buffer(3) for row in canopy])
vegetation=defaultdict(list)
def occupy(x,z):
    vegetation[(int(x//6),int(z//6))].append((x,z))
for x,z in trees:occupy(x,z)
woodland_trees=[]
for patch in surfaces:
    if not patch.get("woodland"):continue
    p=Polygon(patch["ring"],patch["holes"]).buffer(-1.5)
    if p.is_empty:continue
    x0,z0,x1,z1=p.bounds; target=round(p.area/95);count=0
    randomizer=random.Random(patch["id"])
    for _ in range(target*22):
        x,z=randomizer.uniform(x0,x1),randomizer.uniform(z0,z1)
        pt=Point(x,z)
        if not p.contains(pt) or len(clearings.query(pt,predicate="intersects")):continue
        i,j=int(x//6),int(z//6)
        if any((x-tx)**2+(z-tz)**2<33 for a in range(i-1,i+2) for b in range(j-1,j+2)
               for tx,tz in vegetation[(a,b)]):continue
        woodland_trees.append([round(x,1),round(z,1),round(randomizer.uniform(5.4,8.6),1)])
        occupy(x,z);count+=1
        if count>=target:break
landmarks={item["name"]:item["id"] for item in output if item["name"] in profiles}
moat_area=next(area for area in scene["waterAreas"] if area["waterType"]=="moat")
moat_ring=ring(Polygon([south_point(*untwist(*pt)) for pt in moat_area["outer"]]))
moat_decks=[]
for way in ways.values():
    if way["tags"].get("man_made")!="bridge":continue
    pts=[south_point(*untwist((nodes[nid]["lon"]-origin_lon)*dx,(origin_lat-nodes[nid]["lat"])*dz)) for nid in way["nodes"]]
    if len(pts)<4 or pts[0]!=pts[-1]:continue
    deck=Polygon(pts)
    if Polygon(moat_ring).contains(deck.representative_point()):
        moat_decks.append({"id":way["id"],"ring":ring(deck)})
outer_water={"id":int(moat_area["source"].split("/")[-1]),"ring":moat_ring,"decks":moat_decks}
result={"license":"ODbL-1.0","attribution":"© OpenStreetMap contributors","snapshot":scene["metadata"]["fetchedAt"],
        "sources":[SOURCE+"palace.json",SOURCE+"osm-source.json",
                   "https://github.com/watsonbkeel/forbidden-city-3d/tree/05854bc4f404e048a5912c3a3677df00bf91f8e9/data/zones",
                   "https://github.com/watsonbkeel/forbidden-city-3d/tree/05854bc4f404e048a5912c3a3677df00bf91f8e9/src/scene/palace/special"],
        "projection":"Gallery metres; east +X, south +Z. OSM palace axis registered to existing hall and wall anchors. Heights, eaves, route widths and unrecorded colours are approximate.",
        "moat":outer_water,"jinshui":central_channel,"taiheGateLinks":gate_links,"buildings":output,"surfaces":surfaces,"paths":paths,"trees":trees,"treeRows":canopy,
        "illustrativeWoodlandCanopy":woodland_trees,"landmarks":landmarks}
args.output.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"))+"\n")
print("Buildings/walls/gates",len(output),"surfaces",len(surfaces),"paths",len(paths),"trees",len(trees),"rows",len(canopy),"named profiles",len(landmarks))
for name in ["东华门","西华门"]:print(name,project(*by_name[name]["center"]))
