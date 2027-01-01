"""Test planı üretir. Metrajı elle bilinen 10,00 × 8,00 m daire; cm çizilmiş, dosyaya bilerek mm yazılmıştır."""
import sys, ezdxf
d = ezdxf.new("R2000", setup=False); d.encoding = "cp1254"; d.header["$INSUNITS"] = 4
m = d.modelspace()
for ad, renk in [("DUVAR_20",1),("DUVAR_10",30),("KOLON",5),("KOLON_TARAMA",5),("KAPI",3),("PENCERE",4),("MAHAL_ALAN",8),("MAHAL_YAZI",7),
                 ("SERAMIK",140),("PRIZ",2),("ARMATUR",2),("KABLO_TAVASI",6),("SUPURGELIK",52),("TEFRIS",9),("OLCU",7),("ESKI_DUVAR",1)]:
    d.layers.add(ad, color=renk)
d.layers.get("ESKI_DUVAR").freeze()
L = lambda k, *p: [m.add_line(a, b, {"layer": k}) for a, b in zip(p, p[1:])]
def dik(k, x0, y0, x1, y1): return m.add_lwpolyline([(x0,y0),(x1,y0),(x1,y1),(x0,y1)], close=True, dxfattribs={"layer": k})
dik("DUVAR_20", 0, 0, 1000, 800); dik("DUVAR_20", 20, 20, 980, 780)
for x in (500, 510):                       # dikey bölme, kapıda kesik (300-390)
    L("DUVAR_10", (x, 20), (x, 300)); L("DUVAR_10", (x, 390), (x, 780))
for y in (400, 410):                       # yatay bölme, kapıda kesik (600-690)
    L("DUVAR_10", (510, y), (600, y)); L("DUVAR_10", (690, y), (980, y))
L("ESKI_DUVAR", (200, 20), (200, 780))
for x, y in [(0,0),(970,0),(0,740),(970,740)]:
    dik("KOLON", x, y, x+30, y+60)
    h = m.add_hatch(color=5, dxfattribs={"layer": "KOLON"}); h.paths.add_polyline_path([(x,y),(x+30,y),(x+30,y+60),(x,y+60)], is_closed=True)
def kapi(ad, w, t):
    b = d.blocks.new(ad); b.add_line((0,0),(0,w)); b.add_arc((0,0), w, 0, 90); b.add_line((0,0),(0,-t)); b.add_line((w,0),(w,-t))
kapi("KAPI_90x210", 90, 10); kapi("KAPI_100x210", 100, 20)
for ad, w in (("P_150x140",150),("P_60x60",60)):
    b = d.blocks.new(ad)
    for y in (0,10,20): b.add_line((0,y),(w,y))
    b.add_line((0,0),(0,20)); b.add_line((w,0),(w,20))
m.add_blockref("KAPI_100x210", (20, 400), {"layer":"KAPI","rotation":-90})
m.add_blockref("KAPI_90x210", (510, 300), {"layer":"KAPI","rotation":90})
m.add_blockref("KAPI_90x210", (600, 410), {"layer":"KAPI"})
m.add_blockref("P_150x140", (170, 0), {"layer":"PENCERE"}); m.add_blockref("P_150x140", (670, 0), {"layer":"PENCERE"})
m.add_blockref("P_150x140", (170, 780), {"layer":"PENCERE"}); m.add_blockref("P_60x60", (720, 780), {"layer":"PENCERE"})
for ad, k in (("SALON",(20,20,500,780)),("YATAK ODASI",(510,20,980,400)),("MUTFAK",(510,410,980,780))):
    dik("MAHAL_ALAN", *k); m.add_text(ad, height=20, dxfattribs={"layer":"MAHAL_YAZI"}).set_placement(((k[0]+k[2])/2-60,(k[1]+k[3])/2))
h = m.add_hatch(dxfattribs={"layer":"SERAMIK"}); h.set_pattern_fill("ANSI31", scale=20); h.paths.add_polyline_path([(510,410),(980,410),(980,780),(510,780)], is_closed=True)
b = d.blocks.new("PRIZ"); b.add_circle((0,0), 7)
b = d.blocks.new("ARMATUR"); b.add_circle((0,0), 15); b.add_line((-15,0),(15,0)); b.add_line((0,-15),(0,15))
for p in [(30,200),(30,600),(490,150),(490,600),(250,770),(520,100),(970,200),(970,600),(540,770)]: m.add_blockref("PRIZ", p, {"layer":"PRIZ"})
for p in [(260,330),(745,140),(745,520)]: m.add_blockref("ARMATUR", p, {"layer":"ARMATUR"})
L("KABLO_TAVASI", (100,100), (450,100), (450,600)); L("KABLO_TAVASI", (450,100), (100,100))   # 8,50 m + ters yönlü kopya
L("SUPURGELIK", (25,25), (495,25))
dik("TEFRIS", 60, 560, 260, 650); dik("TEFRIS", 700, 200, 900, 360)
m.add_text("10,00", height=15, dxfattribs={"layer":"OLCU"}).set_placement((470,-60)); L("OLCU", (0,-40), (1000,-40))
m.add_text("ŞÖMİNE ÖĞÜN ıç", height=8, dxfattribs={"layer":"OLCU"}).set_placement((30,-80))
d.saveas(sys.argv[1])
