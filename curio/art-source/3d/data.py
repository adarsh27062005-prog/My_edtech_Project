"""Change what the game knows about a place (spots, blocks, light levels, people) without baking its light again.
    python data.py inn-bar inn-room ...
Only for edits that leave the geometry alone; anything you can see has to be baked."""
import gzip, json, runpy, struct, sys, types
from pathlib import Path
import numpy as np
for m in ("bmesh", "bpy", "mathutils"): sys.modules[m] = types.ModuleType(m)          # describing a place needs no Blender, only its two bits of maths

class Vector:
    def __init__(v, a=(0, 0, 0)): v.a = np.array([float(q) for q in a])
    x = property(lambda v: v.a[0], lambda v, q: v.a.__setitem__(0, q)); y = property(lambda v: v.a[1], lambda v, q: v.a.__setitem__(1, q)); z = property(lambda v: v.a[2], lambda v, q: v.a.__setitem__(2, q))
    __len__ = lambda v: len(v.a); __iter__ = lambda v: iter(v.a.tolist()); __getitem__ = lambda v, i: v.a[i].tolist(); __neg__ = lambda v: Vector(-v.a)
    __add__ = lambda v, o: Vector(v.a + np.array(list(o))); __sub__ = lambda v, o: Vector(v.a - np.array(list(o))); __mul__ = __rmul__ = lambda v, k: Vector(v.a * k); __truediv__ = lambda v, k: Vector(v.a / k)
    dot = lambda v, o: float(v.a @ np.array(list(o))); cross = lambda v, o: Vector(np.cross(v.a, np.array(list(o)))); length = property(lambda v: float(np.linalg.norm(v.a))); copy = lambda v: Vector(v.a)
    def normalize(v): v.a = v.a / (np.linalg.norm(v.a) or 1)
    def __setitem__(v, i, q): v.a[i] = q
    normalized = lambda v: Vector(v.a / (np.linalg.norm(v.a) or 1)); lerp = lambda v, o, k: Vector(v.a + (np.array(list(o)) - v.a) * k)

class Matrix:
    def __init__(m, a=None): m.a = np.eye(4) if a is None else np.array(a, float)
    @staticmethod
    def Identity(n=4): return Matrix()
    @staticmethod
    def Translation(v): m = Matrix(); m.a[:3, 3] = list(v); return m
    @staticmethod
    def Diagonal(v): return Matrix(np.diag(list(v)))
    @staticmethod
    def Scale(k, n=4, axis=None):
        if axis is None: return Matrix(np.diag([k, k, k, 1]))
        u = np.array(list(axis), float); u /= np.linalg.norm(u); m = Matrix(); m.a[:3, :3] += (k - 1) * np.outer(u, u); return m
    @staticmethod
    def Rotation(t, n=4, axis="Y"):
        c, q = np.cos(t), np.sin(t); u = np.array({"X": (1, 0, 0), "Y": (0, 1, 0), "Z": (0, 0, 1)}[axis] if isinstance(axis, str) else list(axis), float); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); m = Matrix(); m.a[:3, :3] = np.eye(3) + q * K + (1 - c) * K @ K; return m
    def __matmul__(m, o): return Matrix(m.a @ o.a) if isinstance(o, Matrix) else Vector((m.a @ np.append(np.array(list(o)), 1))[:3])
    determinant = lambda m: float(np.linalg.det(m.a)); copy = lambda m: Matrix(m.a); inverted = lambda m: Matrix(np.linalg.inv(m.a)); translation = property(lambda m: Vector(m.a[:3, 3])); __getitem__ = lambda m, i: m.a[i]
    to_translation = lambda m: Vector(m.a[:3, 3])
    def to_euler(m, order="XYZ"):
        r = m.a[:3, :3]; y = np.arcsin(np.clip(-r[2, 0], -1, 1)); return Vector((np.arctan2(r[2, 1], r[2, 2]), y if abs(np.cos(y)) > 1e-6 else y, np.arctan2(r[1, 0], r[0, 0])))
    def to_3x3(m): q = Matrix(m.a); q.a[:3, 3] = 0; return q
sys.modules["mathutils"].Matrix, sys.modules["mathutils"].Vector = Matrix, Vector

HERE = Path(__file__).parent; OUT = HERE.parent.parent / "public" / "game" / "3d"
sys.path.insert(0, str(HERE))
for name in sys.argv[1:]:
    new = json.loads(json.dumps(runpy.run_path(str(HERE / "places" / f"{name}.py"), run_name="place")["s"].data)); p = OUT / f"{name}.place"; b = gzip.decompress(p.read_bytes()); k = struct.unpack("<I", b[4:8])[0]; head = json.loads(b[8:8 + k]); old = head["place"]
    said = [q for q in new if q not in ("probes", "movers") and new[q] != old.get(q)]
    for q in said: old[q] = new[q]
    if list(new.get("groups", {})) != list(old.get("groups", {})): sys.exit(f"{name}: the light groups changed, bake it")
    h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); p.write_bytes(gzip.compress(b[:4] + struct.pack("<I", len(h)) + h + b[8 + k:], 9)); print(name, "changed:", said or "nothing")
