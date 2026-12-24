import { ARCS, type Ring, SHAPE_ARCS } from './world';

/* Terres du globe : côtes allégées et points déjà placés sur la sphère, pour qu'une image coûte le moins possible. */
const RAD = Math.PI / 180;
export interface GlobeRing { /** x, y, z à la suite. */ p: Float32Array; /** Centre de la terre et cosinus de son étendue. */ c: [number, number, number]; reach: number }
export interface GlobeLand { id: string; tint: number; rings: GlobeRing[] }

/** Douglas-Peucker sans récursion. Chaque arc est allégé une fois : deux voisins gardent la même frontière. */
function thin(p: Ring, tol: number): Ring {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const k = Math.cos(p[a][1] * RAD);
    const [dx, dy] = [(p[b][0] - p[a][0]) * k, p[b][1] - p[a][1]];
    const len = Math.hypot(dx, dy);
    let best = 0;
    let at = 0;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = [(p[i][0] - p[a][0]) * k, p[i][1] - p[a][1]];
      const d = len ? Math.abs(dy * x - dx * y) / len : Math.hypot(x, y);
      if (d > best) [best, at] = [d, i];
    }
    if (best > tol) (keep[at] = 1), stack.push([a, at], [at, b]);
  }
  return p.filter((_, i) => keep[i]);
}
const TOL = 0.22;
let made: GlobeLand[] | null = null;
export function globeLands(): GlobeLand[] {
  if (made) return made;
  const arcs = ARCS.map((a) => thin(a, TOL));
  const point = ([lon, lat]: [number, number]): [number, number, number] => { const c = Math.cos(lat * RAD); return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)]; };
  made = SHAPE_ARCS.map((s) => ({
    id: s.id,
    tint: s.t,
    rings: s.a.flat().flatMap((ids): GlobeRing[] => {
      const pts = ids.flatMap((i, k) => { const r = i >= 0 ? arcs[i] : [...arcs[~i]].reverse(); return k ? r.slice(1) : r; }).map(point);
      if (pts.length < 4) return [];
      const sum = [0, 1, 2].map((j) => pts.reduce((n, v) => n + v[j], 0));
      const len = Math.hypot(...sum) || 1;
      const c = sum.map((v) => v / len) as [number, number, number];
      return [{ p: Float32Array.from(pts.flat()), c, reach: Math.min(...pts.map((v) => v[0] * c[0] + v[1] * c[1] + v[2] * c[2])) }];
    }),
  }));
  return made;
}
