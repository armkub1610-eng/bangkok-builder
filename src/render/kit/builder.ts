import * as T from "three";

// Geometry builder for the city models. A model is one merged mesh with one material: every
// vertex carries its colour, roughness, metalness, night glow and surface pattern, so a whole
// building (walls, glass, signs, trees) is a single instanced draw call.
// Units are tiles; +z is the street side; `y` is always the bottom of a part.
export const P = {
  plain: 0, window: 1, metal: 2, tiles: 3, paver: 4, grass: 5, water: 6, leaf: 7, flag: 8, spin: 9,
  curtain: 10, ribbon: 11, punched: 12, condo: 13, fins: 14, wood: 15, brick: 16, asphalt: 17, thatch: 18, texture: 20,
} as const;
export type Mat = { c: string; p?: number; r?: number; m?: number; g?: number; c2?: string; mu?: number; mv?: number };
export type Paint = string | Mat;
export type Rect = [u0: number, v0: number, u1: number, v1: number];
type V3 = [number, number, number];
type V2 = [number, number];

// Material shorthands.
export const glass = (c = "#5d7f92", g = 0): Mat => ({ c, r: 0.12, m: 0.55, g });
export const metal = (c = "#a9b0b4"): Mat => ({ c, r: 0.42, m: 0.45 });
export const sheet = (c = "#a7adaf"): Mat => ({ c, p: P.metal, r: 0.5, m: 0.3 });
export const tiles = (c = "#a9502f"): Mat => ({ c, p: P.tiles, r: 0.75 });
export const paver = (c = "#b9b1a1"): Mat => ({ c, p: P.paver, r: 0.92 });
export const lawn = (c = "#6d9148"): Mat => ({ c, p: P.grass, r: 1 });
export const water = (c = "#3c7f86"): Mat => ({ c, p: P.water, r: 0.08, m: 0.35 });
export const leaf = (c = "#4d7c33"): Mat => ({ c, p: P.leaf, r: 0.95 });
export const wood = (c = "#7a5233"): Mat => ({ c, p: P.wood, r: 0.8 });
export const brick = (c = "#a4583f"): Mat => ({ c, p: P.brick, r: 0.9 });
export const tar = (c = "#4b4f52"): Mat => ({ c, p: P.asphalt, r: 0.95 });
export const thatch = (c = "#a98a55"): Mat => ({ c, p: P.thatch, r: 1 });
export const glow = (c: string, g = 2.2): Mat => ({ c, g, r: 0.6 });
// A facade: wall colour, glass colour, module width and storey height in tiles.
export const facade = (style: number, wall: string, pane: string, mu = 0.09, mv = 0.16): Mat => ({ c: wall, c2: pane, p: style, mu, mv, r: 0.75 });

const tmp = new T.Color();
const toMat = (p: Paint): Mat => (typeof p === "string" ? { c: p } : p);
export class Kit {
  position: number[] = [];
  normal: number[] = [];
  color: number[] = [];
  color2: number[] = [];
  uv: number[] = [];
  fx: number[] = [];
  smoke: V3[] = [];
  private m = new T.Matrix4();
  private n = new T.Matrix3();
  private a = new T.Vector3();
  private seed: number;
  constructor(public rich: boolean, public v: number, seed = 7) {
    this.seed = seed * 7919 + v * 104729 + 13;
  }
  rnd() {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  pick<A>(list: readonly A[]): A {
    return list[Math.floor(this.rnd() * list.length)];
  }
  // Small parts that are left out of the distant version of the model.
  fine(fn: () => void) {
    if (this.rich) fn();
  }
  // Runs `fn` in a frame moved to (x, y, z) and turned by `ry`.
  at(x: number, y: number, z: number, ry: number, fn: () => void, scale = 1) {
    const old = this.m.clone(),
      oldN = this.n.clone();
    this.m.multiply(new T.Matrix4().makeRotationY(ry).scale(new T.Vector3(scale, scale, scale)).setPosition(x, y, z));
    this.n.setFromMatrix4(this.m);
    fn();
    this.m.copy(old);
    this.n.copy(oldN);
  }
  tilt(x: number, y: number, z: number, rx: number, rz: number, fn: () => void) {
    const old = this.m.clone(),
      oldN = this.n.clone();
    this.m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)).setPosition(x, y, z));
    this.n.setFromMatrix4(this.m);
    fn();
    this.m.copy(old);
    this.n.copy(oldN);
  }
  private vert(p: V3, nor: V3, uv: V2, mat: Mat) {
    this.a.set(...p).applyMatrix4(this.m);
    this.position.push(this.a.x, this.a.y, this.a.z);
    this.a.set(...nor).applyMatrix3(this.n).normalize();
    this.normal.push(this.a.x, this.a.y, this.a.z);
    tmp.set(mat.c);
    this.color.push(tmp.r, tmp.g, tmp.b);
    tmp.set(mat.c2 ?? mat.c);
    this.color2.push(tmp.r, tmp.g, tmp.b);
    this.uv.push(...uv);
    this.fx.push(mat.r ?? 0.85, mat.m ?? 0, mat.g ?? 0, mat.p ?? 0);
  }
  tri(a: V3, b: V3, c: V3, paint: Paint, uv: [V2, V2, V2] = [[0, 0], [1, 0], [0.5, 1]], nor?: [V3, V3, V3]) {
    const mat = toMat(paint);
    const n: V3 = [
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    ];
    if (Math.hypot(...n) < 1e-12) return;
    this.vert(a, nor?.[0] ?? n, uv[0], mat);
    this.vert(b, nor?.[1] ?? n, uv[1], mat);
    this.vert(c, nor?.[2] ?? n, uv[2], mat);
  }
  // Corners anticlockwise from bottom left as seen from outside.
  quad(a: V3, b: V3, c: V3, d: V3, paint: Paint, w = 1, h = 1, nor?: [V3, V3, V3, V3], u0 = 0) {
    const mat = toMat(paint),
      facadeLike = (mat.p ?? 0) >= P.curtain && (mat.p ?? 0) <= P.fins,
      U = facadeLike ? Math.max(1, Math.round(w / (mat.mu ?? 0.1))) : w,
      V = facadeLike ? Math.max(1, Math.round(h / (mat.mv ?? 0.16))) : h;
    this.tri(a, b, c, mat, [[u0, 0], [u0 + U, 0], [u0 + U, V]], nor && [nor[0], nor[1], nor[2]]);
    this.tri(a, c, d, mat, [[u0, 0], [u0 + U, V], [u0, V]], nor && [nor[0], nor[2], nor[3]]);
  }
  // Box with its base at y. `top` paints the roof separately; `skip` leaves out the underside.
  box(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint, top?: Paint) {
    const mat = toMat(paint),
      isFacade = (mat.p ?? 0) >= P.curtain && (mat.p ?? 0) <= P.fins,
      lid: Paint = top ?? (isFacade ? "#8d8f8c" : mat),
      x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], mat, w, h);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], mat, w, h);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], mat, d, h);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], mat, d, h);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], lid, w, d);
    if (y > 0.13) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], lid, w, d);
  }
  // Extruded footprint (points anticlockwise seen from above, z towards the viewer).
  prism(pts: V2[], y: number, h: number, paint: Paint, o: { top?: Paint; scale?: number; smooth?: boolean; shift?: V2; bottom?: boolean } = {}) {
    const mat = toMat(paint),
      s = o.scale ?? 1,
      [sx, sz] = o.shift ?? [0, 0],
      cx = pts.reduce((a, p) => a + p[0], 0) / pts.length,
      cz = pts.reduce((a, p) => a + p[1], 0) / pts.length,
      up = pts.map(([a, b]): V2 => [cx + (a - cx) * s + sx, cz + (b - cz) * s + sz]),
      N = pts.length,
      side = pts.map((p, i): V3 => {
        const q = pts[(i + 1) % N];
        return [-(q[1] - p[1]), 0, q[0] - p[0]].map((k) => k / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)) as V3;
      }),
      avg = side.map((n, i): V3 => {
        const q = side[(i + N - 1) % N];
        return [n[0] + q[0], 0, n[2] + q[2]];
      }),
      facadeLike = (mat.p ?? 0) >= P.curtain && (mat.p ?? 0) <= P.fins;
    let u = 0;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N,
        [ax, az] = pts[i], [bx, bz] = pts[j], [cx2, cz2] = up[j], [dx, dz] = up[i],
        w = Math.hypot(bx - ax, bz - az),
        nn: [V3, V3, V3, V3] | undefined = o.smooth ? [avg[i], avg[j], avg[j], avg[i]] : undefined;
      this.quad([ax, y, az], [bx, y, bz], [cx2, y + h, cz2], [dx, y + h, dz], mat, w, h, nn, u);
      u += facadeLike ? Math.max(1, Math.round(w / (mat.mu ?? 0.1))) : w;
    }
    const lid = o.top ?? (facadeLike ? "#8d8f8c" : mat);
    if (s > 0.01) this.cap(up, y + h, lid);
    if (o.bottom || y > 0.3) this.cap([...pts].reverse(), y, lid, true);
  }
  private cap(pts: V2[], y: number, paint: Paint, down = false) {
    const ring = pts.map(([a, b]) => new T.Vector2(a, b));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(ring, [])) {
      const v = [a, b, c].map((i): V3 => [pts[i][0], y, pts[i][1]]),
        t = [a, b, c].map((i): V2 => [pts[i][0], pts[i][1]]) as [V2, V2, V2],
        up = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) > 0;
      if (up !== down) this.tri(v[0], v[1], v[2], paint, t);
      else this.tri(v[0], v[2], v[1], paint, [t[0], t[2], t[1]]);
    }
  }
  cyl(x: number, y: number, z: number, r: number, h: number, paint: Paint, o: { r2?: number; n?: number; top?: Paint } = {}) {
    const n = Math.max(5, Math.round((o.n ?? 14) * (this.rich ? 1 : 0.55)));
    this.prism(circle(x, z, r, r, n), y, h, paint, { scale: (o.r2 ?? r) / r, smooth: true, top: o.top });
  }
  // A bar between two points.
  bar(a: V3, b: V3, r: number, paint: Paint, n = 5) {
    const A = new T.Vector3(...a), dir = new T.Vector3(...b).sub(A), len = dir.length();
    const g = new T.CylinderGeometry(r, r, len, n, 1);
    this.geo(g, paint, new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())).setPosition(A.addScaledVector(dir, len / 2)));
  }
  // A cable sagging between two points.
  wire(a: V3, b: V3, sag: number, r = 0.0018, paint: Paint = "#33383c") {
    let last = a;
    for (let i = 1; i <= 5; i++) {
      const t = i / 5,
        p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      this.bar(last, p, r, paint, 3);
      last = p;
    }
  }
  geo(source: T.BufferGeometry, paint: Paint, matrix = new T.Matrix4()) {
    const g = source.index ? source.toNonIndexed() : source,
      mat = toMat(paint), nm = new T.Matrix3().getNormalMatrix(matrix),
      p = g.getAttribute("position"), n = g.getAttribute("normal"), uv = g.getAttribute("uv"),
      A = new T.Vector3(), B = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      A.fromBufferAttribute(p, i).applyMatrix4(matrix);
      B.fromBufferAttribute(n, i).applyMatrix3(nm);
      this.vert([A.x, A.y, A.z], [B.x, B.y, B.z], uv ? [uv.getX(i), uv.getY(i)] : [0, 0], mat);
    }
  }
  ball(x: number, y: number, z: number, r: number, paint: Paint, squash = 1, n = 10) {
    const k = this.rich ? n : Math.max(5, n >> 1);
    this.geo(new T.SphereGeometry(r, k, Math.max(3, k >> 1)), paint, new T.Matrix4().makeScale(1, squash, 1).setPosition(x, y, z));
  }
  // A roll of cloth or paper lying along z.
  geoRoll(x: number, y: number, z: number, c: string) {
    this.geo(new T.CylinderGeometry(0.021, 0.021, 0.16, 10).rotateX(Math.PI / 2), c, new T.Matrix4().setPosition(x, y, z));
  }
  // Ridged roof with the ridge along x; `gable` paints the triangular ends.
  gable(x: number, y: number, z: number, w: number, h: number, d: number, roof: Paint, gable: Paint = "#e6dfd0", over = 0.03) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2,
      X0 = x0 - over, X1 = x1 + over, drop = (over * h) / (d / 2), Z0 = z0 - over, Z1 = z1 + over, t = 0.014,
      len = Math.hypot(d / 2 + over, h + drop);
    this.tri([x1, y, z1], [x1, y, z0], [x1, y + h, z], gable, [[0, 0], [d, 0], [d / 2, h]]);
    this.tri([x0, y, z0], [x0, y, z1], [x0, y + h, z], gable, [[0, 0], [d, 0], [d / 2, h]]);
    this.quad([X0, y - drop + t, Z1], [X1, y - drop + t, Z1], [X1, y + h + t, z], [X0, y + h + t, z], roof, X1 - X0, len);
    this.quad([X1, y - drop + t, Z0], [X0, y - drop + t, Z0], [X0, y + h + t, z], [X1, y + h + t, z], roof, X1 - X0, len);
    this.quad([X1, y - drop, Z1], [X0, y - drop, Z1], [X0, y + h, z], [X1, y + h, z], "#a8937a");
    this.quad([X0, y - drop, Z0], [X1, y - drop, Z0], [X1, y + h, z], [X0, y + h, z], "#a8937a");
    const edge = "#efe9dc";
    for (const s of [-1, 1]) {
      const X = s < 0 ? X0 : X1;
      for (const [zz, dir] of [[Z1, 1], [Z0, -1]] as const) {
        const q: V3[] = [[X, y - drop, zz], [X, y + h, z], [X, y + h + t, z], [X, y - drop + t, zz]];
        if (s * dir < 0) q.reverse();
        this.quad(q[3], q[2], q[1], q[0], edge);
        this.quad(q[0], q[1], q[2], q[3], edge);
      }
    }
    for (const [zz, a, b] of [[Z1, X0, X1], [Z0, X1, X0]] as const) this.quad([a, y - drop, zz], [b, y - drop, zz], [b, y - drop + t, zz], [a, y - drop + t, zz], edge);
    this.fine(() => this.box(x, y + h + t - 0.006, z, X1 - X0, 0.014, 0.022, toMat(roof).c));
  }
  hip(x: number, y: number, z: number, w: number, h: number, d: number, roof: Paint, over = 0.035) {
    const W = w / 2 + over, D = d / 2 + over, long = W >= D, rx = long ? W - D * 0.9 : 0, rz = long ? 0 : D - W * 0.9;
    const a: V3 = [x - W, y, z + D], b: V3 = [x + W, y, z + D], c: V3 = [x + W, y, z - D], e: V3 = [x - W, y, z - D];
    this.box(x, y - 0.012, z, 2 * W, 0.012, 2 * D, "#e9e2d3");
    const slope = Math.hypot(h, Math.min(W, D));
    if (long) {
      const p: V3 = [x - rx, y + h, z], q: V3 = [x + rx, y + h, z];
      this.quad(a, b, q, p, roof, 2 * W, slope);
      this.quad(c, e, p, q, roof, 2 * W, slope);
      this.tri(b, c, q, roof, [[0, 0], [2 * D, 0], [D, slope]]);
      this.tri(e, a, p, roof, [[0, 0], [2 * D, 0], [D, slope]]);
    } else {
      const p: V3 = [x, y + h, z + rz], q: V3 = [x, y + h, z - rz];
      this.quad(b, c, q, p, roof, 2 * D, slope);
      this.quad(e, a, p, q, roof, 2 * D, slope);
      this.tri(a, b, p, roof, [[0, 0], [2 * W, 0], [W, slope]]);
      this.tri(c, e, q, roof, [[0, 0], [2 * W, 0], [W, slope]]);
    }
  }
  // A picture from the atlas on a panel facing +z (use `at` to turn it).
  picture(x: number, y: number, z: number, w: number, h: number, rect: Rect, g = 1.2) {
    const mat: Mat = { c: "#ffffff", p: P.texture, r: 0.5, g }, [u0, v0, u1, v1] = rect, x0 = x - w / 2, x1 = x + w / 2;
    this.tri([x0, y, z], [x1, y, z], [x1, y + h, z], mat, [[u0, v0], [u1, v0], [u1, v1]]);
    this.tri([x0, y, z], [x1, y + h, z], [x0, y + h, z], mat, [[u0, v0], [u1, v1], [u0, v1]]);
  }
  // Framed window on a wall facing +z; some rooms are lit at night.
  win(x: number, y: number, z: number, w: number, h: number, frame = "#e9e6de", pane = "#476070") {
    this.fine(() => this.box(x, y - 0.008, z, w + 0.02, h + 0.016, 0.012, frame));
    const u = this.rnd() * 50, mat: Mat = { c: pane, p: P.window, r: 0.12, m: 0.4 }, d = z + (this.rich ? 0.0075 : 0.002);
    const a: V2 = [u, u];
    this.tri([x - w / 2, y, d], [x + w / 2, y, d], [x + w / 2, y + h, d], mat, [a, a, a]);
    this.tri([x - w / 2, y, d], [x + w / 2, y + h, d], [x - w / 2, y + h, d], mat, [a, a, a]);
    this.fine(() => this.box(x, y, z + 0.004, 0.005, h, 0.012, frame));
  }
  // Runs `fn` once per side of a w x d block so front details repeat all round.
  around(w: number, d: number, fn: (width: number, side: number) => void, sides = [0, 1, 2, 3], x = 0, z = 0) {
    for (const s of sides) {
      const odd = s % 2 === 1, off = (odd ? w : d) / 2;
      this.at(x + [0, 1, 0, -1][s] * off, 0, z + [1, 0, -1, 0][s] * off, (s * Math.PI) / 2, () => fn(odd ? d : w, s));
    }
  }
  // Everything drawn in `fn` turns slowly about a pivot in the model's xy plane.
  spin(px: number, py: number, fn: () => void) {
    const from = this.fx.length / 4;
    fn();
    for (let i = from; i < this.fx.length / 4; i++) {
      this.fx[i * 4 + 3] = P.spin;
      this.uv[i * 2] = px;
      this.uv[i * 2 + 1] = py;
    }
  }
  build() {
    const g = new T.BufferGeometry(),
      set = (name: string, data: number[], size: number) => g.setAttribute(name, new T.Float32BufferAttribute(data, size));
    set("position", this.position, 3);
    set("normal", this.normal, 3);
    set("tone", this.color, 3);
    set("tone2", this.color2, 3);
    set("uv", this.uv, 2);
    set("fx", this.fx, 4);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}
export function circle(x: number, z: number, rx: number, rz = rx, n = 16, from = 0): V2[] {
  return Array.from({ length: n }, (_, i): V2 => {
    const a = from - (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * rx, z + Math.sin(a) * rz];
  }).reverse().map(([a, b]): V2 => [a, 2 * z - b]);
}
// Rectangle with rounded corners.
export function rounded(x: number, z: number, w: number, d: number, r: number, n = 4): V2[] {
  const out: V2[] = [];
  for (const [i, [sx, sz]] of ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).entries())
    for (let k = 0; k <= n; k++) {
      const a = Math.PI / 2 - (i + k / n) * (Math.PI / 2);
      out.push([x + sx * (w / 2 - r) + Math.cos(a) * r, z + sz * (d / 2 - r) + Math.sin(a) * r]);
    }
  return out;
}
