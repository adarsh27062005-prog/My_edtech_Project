"""Look at a model alone, before it goes into a place:
    blender --background --python preview.py -- <folder for the pictures> name[:deg,deg…[:zoom[:x,y,z]]] ...
Names: everything that fronts.py, machines.py and wares.py register, and FREE below. deg says where the camera stands (0 = in
front), x,y,z what it looks at. Backs of faces come out magenta: the game doesn't draw them, so a patch of it is a hole."""
import math, re, sys, time
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import bpy, kit, fronts, machines, wares, players, rooms
from kit import *
out, *names = sys.argv[sys.argv.index("--") + 1:]; Path(out).mkdir(parents=True, exist_ok=True)
def hung(s, fine):
    with s.at(0, 1.96, 0), s.props(): machines.gondola(s, "white", fine)


# across, up, and where the wall behind it stands (None: it stands on open ground)
SIZE = {"fuse-box": (1.45, 1.27, -.002), "fuse-box-12": (1.45, 1.27, -.002), "fuse-box-34": (1.45, 1.27, -.002), "switchboard": (1.02, 1.125, -.014), "gauge": (.5, .49, -.191), "jalebi": (1.25, .54, None), "bangles": (1.42, 1.38, -.01), "tool-board": (1.75, 1.115, -.014), "stand-coat": (.82, 1.79, None), "stand-dress": (.98, 1.775, None), "rail-coats": (1.2, 1.86, -.3), "rail-costumes": (2.12, 1.86, -.36), "stag": (.74, .82, -.001), "shelf-chai": (1.32, .69, -.001), "shelf-chaat": (1.32, .69, -.001), "shelf-lassi": (1.32, .62, -.001)}
FREE = {"shoe": (.30, .13, None, lambda s: wares.shoe(s, "leather-brown")), "boot": (.30, .20, None, lambda s: wares.shoe(s, "leather-black", True, -1)), "hat": (.42, .16, None, lambda s: rooms.hat(s, 0, 0, 0, 0, 0, 0, "felt", .165, .125)), "top-hat": (.34, .22, None, lambda s: rooms.headgear(s, "black", .152, .083, [(.0815, .06), (.0820, .12), (.0865, .178), (.0850, .189), (.0780, .1925), (0, .1915)], .026, 0., "charcoal", .034)), "gondola": (1.6, 2.0, None, lambda s: hung(s, True)), "gondola-far": (1.6, 2.0, None, lambda s: hung(s, False)), **{n: (.75, 1.1, None, lambda s, n=n: players.on_strings(s, n)) for n in players.PUPPETS}, **{f"wig-{k}": (.30, .42, None, lambda s, k=k: players.wig(s, k)) for k in ("judge", "black", "red", "brown")}, "domino": (.24, .30, None, lambda s: players.on_stand(s, players.domino)), "fool": (.30, .40, None, lambda s: players.on_stand(s, players.fool)), "false-nose": (.20, .28, None, lambda s: players.on_stand(s, players.false_nose)), "whisker-card": (.24, .16, None, lambda s: players.card(s, "black")), "knife": (.45, .62, -.024, lambda s: machines.knife_switch(s, .62)), "knife-off": (.45, .62, -.024, lambda s: machines.knife_switch(s, .62, "lever-x")), "generator": (1.7, 1.45, None, lambda s: machines.generator(s)), "van": (4.2, 2.2, None, lambda s: machines.van(s)), "motor": (1.7, 1.35, None, lambda s: machines.motor(s)), "balloons": (1.0, 1.9, None, lambda s: machines.balloons(s, 0, .3, 0))}
MADE = {q.strip('"'): (float(r), float(m)) for q, r, m in re.findall(r'([\w-]+|"[\w-]+"): \["[\w-]*", ([\d.]+), ([\d.]+)(?:, [\d.]+)?\]', (HERE / "../../src/world/paint.ts").read_text(encoding="utf8"))}          # how rough, how metallic: as in the game


def paint():
    for m in bpy.data.materials:
        nt = m.node_tree; b = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None); q = m.name.split("~")[0]
        if not b: continue
        for l in list(nt.links):
            if l.to_socket == b.inputs["Normal"]: nt.links.remove(l)
        b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = MADE.get(q, (.6, 0))
        if "Specular IOR Level" in b.inputs: b.inputs["Specular IOR Level"].default_value = .5
        g = nt.nodes.new("ShaderNodeNewGeometry"); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (1, 0, .8, 1); x = nt.nodes.new("ShaderNodeMixShader"); o = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        nt.links.new(g.outputs["Backfacing"], x.inputs[0]); nt.links.new(b.outputs[0], x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0])


for q in names:
    n, *f = q.split(":"); t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; s = kit.Set("preview", 1)
    if n in FREE: w, h, wall, make = FREE[n]; make(s)
    else: w, h, wall = SIZE.get(n, (1, 1.4, -.05)); fronts.MODELS[n](s, w, h, n)
    tris = 0
    for k, m in [("big", s.big), ("small", s.small), *s.movers.items()]:
        if not m.f: continue
        tris += sum(len(c) - 2 for c in m.f); o = kit.make_object(k, m)
        if k in s.movers: d = s.data["movers"][k]; o.location = kit.to_blender(d["at"]); p = d.get("pose"); o.rotation_euler = (0, 0, math.radians(d["ry"])); print("mover", k, d)
        if k in s.movers and p: o.matrix_world = Matrix.Translation(kit.to_blender([a + b for a, b in zip(d["at"], p[:3])])) @ (lambda G: Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))) @ G @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))))(Matrix.Rotation(p[3], 4, "X") @ Matrix.Rotation(p[4], 4, "Y") @ Matrix.Rotation(p[5], 4, "Z"))
    paint(); print("TRIS", n, tris)
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; bg = next(a for a in wd.node_tree.nodes if a.type == "BACKGROUND"); bg.inputs[0].default_value = (.62, .70, .82, 1); bg.inputs[1].default_value = .55
    d = bpy.data.lights.new("s", "SUN"); d.energy = 2.6; d.angle = .12; o = bpy.data.objects.new("s", d); o.rotation_euler = (math.radians(48), 0, math.radians(-32)); sc.collection.objects.link(o)
    grey = bpy.data.materials.new("grey"); grey.use_nodes = True; next(a for a in grey.node_tree.nodes if a.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (.42, .40, .37, 1)
    g = bpy.data.meshes.new("g"); L = 9; low = -.4 if wall is not None else 0; g.from_pydata([(-L, -L, low), (L, -L, low), (L, L, low), (-L, L, low)] + ([(-L, -wall, -L), (L, -wall, -L), (L, -wall, L), (-L, -wall, L)] if wall is not None else []), [], [(0, 1, 2, 3)] + ([(4, 5, 6, 7)] if wall is not None else [])); g.materials.append(grey); sc.collection.objects.link(bpy.data.objects.new("g", g))
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 760, 560; sc.view_settings.view_transform = "AgX" if "AgX" in [a.name for a in type(sc.view_settings).bl_rna.properties["view_transform"].enum_items] else "Standard"; sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92
    c = bpy.data.cameras.new("c"); c.angle = math.radians(34); co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); sc.camera = co
    A = [float(a) for a in f[0].split(",")] if f and f[0] else [-38, 38]; zoom = float(f[1]) if len(f) > 1 else 1; at = Vector([float(a) for a in f[2].split(",")]) if len(f) > 2 else Vector((0, h / 2, 0)); D = max(w / .82, h / .62) / (2 * math.tan(c.angle / 2)) * 1.06 / zoom
    for i, a in enumerate(A):
        e = math.radians(16 if wall is not None else 20); a = math.radians(a); p = at + D * Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e))); co.location = kit.to_blender(p); co.rotation_euler = (Vector(kit.to_blender(at)) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = str(Path(out).resolve() / f"{n}-{i}.jpg"); bpy.ops.render.render(write_still=True)
    print("DONE", n, round(time.time() - t0, 1))
