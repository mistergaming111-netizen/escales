import { Minus, Plus, RotateCcw } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { globeLands } from '../lib/globe';
import { L } from '../lib/i18n';
import { palette } from '../lib/look';
import { unlock, useStore } from '../lib/storage';
import { BY_ID, COUNTRIES, MAP_EDGE, MAP_H, MAP_PATHS, MAP_W, outline, project, unproject } from '../lib/world';

export type Fill = (id: string) => string | undefined;
const GREY = 'rgb(255 255 255 / .28)';
/** Pays trop petits pour être visés : un disque les signale. */
const SMALL = COUNTRIES.filter((c) => c.area < 6500 || c.id === 'TUV');

/** Dessine un pays seul. */
export function Outline({ id, className = '', fill = 'rgb(var(--land-0, 246 196 69))' }: { id: string; className?: string; fill?: string }) {
  const d = useMemo(() => outline(id), [id]);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d={d} fill={fill} stroke="#10243a" strokeWidth=".9" strokeLinejoin="round" fillRule="evenodd" />
    </svg>
  );
}

const Lands = memo(function Lands({ fill, hover, edge, rest = GREY }: { fill?: Fill; hover: boolean; edge?: Fill; rest?: string }) {
  return (
    <g stroke="#10243a" strokeWidth=".7" strokeLinejoin="round" clipPath="url(#es-edge)">
      <clipPath id="es-edge"><path d={MAP_EDGE} /></clipPath>
      {MAP_PATHS.map((p, i) => (
        <path key={i} d={p.d} data-id={p.id} vectorEffect="non-scaling-stroke" className={hover && p.id ? 'es-land' : ''} style={{ fill: p.id ? fill?.(p.id) ?? `var(--land-${p.tint})` : rest, stroke: p.id ? edge?.(p.id) : edge && rest }} />
      ))}
    </g>
  );
});

/** Planisphère : glisser pour se déplacer, molette, pincement ou boutons pour zoomer. */
export function WorldMap({ fill, onPick, children, className = 'aspect-[16/10]', focus, small = true, smallFill, edge, rest }: {
  fill?: Fill;
  onPick?: (id: string, lon: number, lat: number) => void;
  /** Repères ajoutés par-dessus, en coordonnées de carte. */
  children?: ReactNode;
  className?: string;
  /** Recentre la carte : [lon, lat, zoom]. */
  focus?: [number, number, number] | null;
  small?: boolean;
  smallFill?: Fill;
  /** Couleur des frontières, et des terres hors jeu. */
  edge?: Fill;
  rest?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const view = useRef({ x: 0, y: 0, k: 1 });
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  /** Taille de la vue au zoom 1 : toute la hauteur de la carte, quelle que soit la forme du cadre. */
  const size = useCallback(() => {
    const r = svg.current!.getBoundingClientRect();
    const w = (MAP_H * (r.width || 16)) / (r.height || 10);
    return { w, h: MAP_H, min: Math.min(1, w / MAP_W) };
  }, []);
  const apply = useCallback(() => {
    const v = view.current;
    const s = size();
    v.k = Math.min(14, Math.max(s.min, v.k));
    const w = s.w / v.k;
    const h = s.h / v.k;
    v.x = w >= MAP_W ? (MAP_W - w) / 2 : Math.min(MAP_W - w, Math.max(0, v.x));
    v.y = h >= MAP_H ? (MAP_H - h) / 2 : Math.min(MAP_H - h, Math.max(0, v.y));
    svg.current?.setAttribute('viewBox', `${v.x} ${v.y} ${w} ${h}`);
    svg.current?.style.setProperty('--dot', String(1 / v.k ** 0.75));
  }, [size]);
  const center = useCallback((lon: number, lat: number, k: number) => {
    const [x, y] = project(lon, lat);
    const s = size();
    view.current = { k, x: x - s.w / k / 2, y: y - s.h / k / 2 };
    apply();
  }, [apply, size]);
  const at = useCallback((cx: number, cy: number) => {
    const p = new DOMPoint(cx, cy).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [p.x, p.y] as [number, number];
  }, []);
  const zoom = useCallback((f: number, cx?: number, cy?: number) => {
    const v = view.current;
    const r = svg.current!.getBoundingClientRect();
    const [x, y] = at(cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2);
    const k = Math.min(14, Math.max(size().min, v.k * f));
    v.x = x - ((x - v.x) * v.k) / k;
    v.y = y - ((y - v.y) * v.k) / k;
    v.k = k;
    apply();
  }, [apply, at, size]);
  useEffect(() => {
    if (focus) center(focus[0], focus[1], focus[2] * size().min);
    else center(15, 20, 1);
  }, [focus?.[0], focus?.[1], focus?.[2], center, size]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = svg.current!;
    const ro = new ResizeObserver(() => svg.current && apply());
    ro.observe(el);
    const wheel = (e: WheelEvent) => (e.preventDefault(), zoom(e.deltaY < 0 ? 1.22 : 1 / 1.22, e.clientX, e.clientY));
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener('wheel', wheel);
    };
  }, [zoom, apply]);
  const paint = smallFill ?? fill;
  return (
    <div className={`relative overflow-hidden border-2 border-[#10243a] bg-sea-deep ${className}`} data-testid="map">
      <svg
        ref={svg} viewBox={`0 0 ${MAP_W} ${MAP_H}`} preserveAspectRatio="xMidYMid meet" className="block h-full w-full touch-none select-none" style={{ cursor: onPick ? 'crosshair' : 'grab' }}
        onPointerDown={(e) => {
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pts.current.size === 1) moved.current = 0;
        }}
        onPointerMove={(e) => {
          const p = pts.current.get(e.pointerId);
          if (!p) return;
          const others = [...pts.current].filter(([k]) => k !== e.pointerId).map(([, q]) => q);
          if (others.length) {
            const o = others[0];
            zoom(Math.hypot(e.clientX - o.x, e.clientY - o.y) / Math.max(1, Math.hypot(p.x - o.x, p.y - o.y)), (e.clientX + o.x) / 2, (e.clientY + o.y) / 2);
            moved.current = 99;
          } else {
            moved.current += Math.hypot(e.clientX - p.x, e.clientY - p.y);
            if (moved.current > 7) {
              svg.current!.setPointerCapture(e.pointerId);
              const [ax, ay] = at(p.x, p.y);
              const [bx, by] = at(e.clientX, e.clientY);
              view.current.x -= bx - ax;
              view.current.y -= by - ay;
              apply();
            }
          }
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerUp={(e) => pts.current.delete(e.pointerId)}
        onPointerCancel={(e) => pts.current.delete(e.pointerId)}
        onClick={(e) => {
          if (!onPick || moved.current > 7) return;
          const [x, y] = at(e.clientX, e.clientY);
          const [lon, lat] = unproject(x, y);
          onPick((e.target as SVGElement).dataset?.id ?? '', lon, lat);
        }}
      >
        <g fill="none" stroke="rgb(255 255 255 / .16)" strokeWidth="1">{GRID.map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}</g>
        <Lands fill={fill} hover={!!onPick} edge={edge} rest={rest} />
        {small && SMALL.map((c) => {
          const [x, y] = project(c.cap[1], c.cap[0]);
          if (paint?.(c.id) === 'none') return null;
          return <circle key={c.id} cx={x} cy={y} r="4.4" data-id={c.id} stroke="#10243a" strokeWidth="1" vectorEffect="non-scaling-stroke" className={onPick ? 'es-land' : ''} style={{ fill: paint?.(c.id) ?? '#fff', transform: 'scale(var(--dot))', transformOrigin: `${x}px ${y}px` }} />;
        })}
        {children}
      </svg>
      <div className="absolute bottom-2 right-2 flex flex-col gap-1">
        {[[Plus, () => zoom(1.6), L('Zoomer', 'Zoom in')], [Minus, () => zoom(1 / 1.6), L('Dézoomer', 'Zoom out')], [RotateCcw, () => center(0, 20, size().min), L('Voir toute la carte', 'See the whole map')]].map(([I, fn, label], i) => {
          const Icon = I as typeof Plus;
          return <button key={i} onClick={fn as () => void} aria-label={label as string} title={label as string} className="border-2 border-[#10243a] bg-white p-1.5 text-[#10243a] hover:bg-[#ffc93c]"><Icon className="h-5 w-5" /></button>;
        })}
      </div>
    </div>
  );
}
const GRID = [
  ...[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => `M${Array.from({ length: 29 }, (_, i) => project(lon, -58 + i * 5).join(' ')).join('L')}`),
  ...[-40, -20, 0, 20, 40, 60].map((lat) => `M${project(-180, lat).join(' ')}L${project(180, lat).join(' ')}`),
];
/** Épingle à tête ronde, plantée en un point de la carte. */
export function Pin({ lon, lat, color = '#d63020' }: { lon: number; lat: number; color?: string }) {
  const [x, y] = project(lon, lat);
  return (
    <g style={{ transform: 'scale(var(--dot))', transformOrigin: `${x}px ${y}px`, pointerEvents: 'none' }}>
      <path d={`M${x} ${y}v-15`} stroke="#10243a" strokeWidth="2" />
      <circle cx={x} cy={y - 18} r="6.5" fill={color} stroke="#10243a" strokeWidth="1.6" />
      <circle cx={x - 2} cy={y - 20} r="1.7" fill="#fff" opacity=".8" />
    </g>
  );
}

const RAD = Math.PI / 180;
const GRATICULE = [
  ...Array.from({ length: 12 }, (_, m) => Array.from({ length: 33 }, (_, i): [number, number] => [-180 + m * 30, -80 + i * 5])),
  ...[-60, -30, 0, 30, 60].map((p) => Array.from({ length: 73 }, (_, i): [number, number] => [-180 + i * 5, p])),
];
/** Globe que l'on fait tourner à la main. */
export function Globe({ fill, focus, spin = 0, className = '', path }: { fill?: Fill; focus?: [number, number] | null; spin?: number; className?: string; path?: [number, number][] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cam = useRef({ lon: focus?.[0] ?? 10, lat: focus?.[1] ?? 22, vx: 0, vy: 0, drag: false, to: null as [number, number] | null });
  const props = useRef({ fill, spin, path });
  props.current = { fill, spin, path };
  const wake = useRef<() => void>(() => {});
  useStore();
  const look = palette();
  useEffect(() => {
    if (focus) cam.current.to = focus;
    wake.current();
  }, [focus?.[0], focus?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => wake.current(), [fill, path, look]);
  const repaint = useRef<() => void>(() => {});
  useEffect(() => repaint.current(), [look]);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let turns = 0;
    let seen = true;
    let sea = '';
    const world = globeLands();
    const draw = () => {
      // Au-delà de 1,5 point par pixel, l'œil ne voit pas la différence mais l'image coûte deux fois plus.
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const s = c.clientWidth;
      if (s < 20) return;
      if (c.width !== Math.round(s * dpr)) c.width = c.height = Math.round(s * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, s, s);
      const h = s / 2;
      const R = h - 4;
      const { lon, lat } = cam.current;
      const [sa, ca, so, co] = [Math.sin(lat * RAD), Math.cos(lat * RAD), Math.sin(lon * RAD), Math.cos(lon * RAD)];
      // Repère de la caméra : droite, haut, vers le joueur.
      const [rx, ry] = [-so, co];
      const [ux, uy, uz] = [-sa * co, -sa * so, ca];
      const [fx, fy, fz] = [ca * co, ca * so, sa];
      const proj = (x: number, y: number): [number, number, number] => {
        const k = Math.cos(y * RAD);
        const [a, b, d] = [k * Math.cos(x * RAD), k * Math.sin(x * RAD), Math.sin(y * RAD)];
        return [a * rx + b * ry, a * ux + b * uy + d * uz, a * fx + b * fy + d * fz];
      };
      sea ||= `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--sea-light').trim().split(' ').join(',')})`;
      g.beginPath();
      g.arc(h, h, R, 0, 7);
      g.fillStyle = sea;
      g.fill();
      const add = (pts: [number, number][]) => {
        let on = false;
        for (const [x, y] of pts) {
          const [px, py, z] = proj(x, y);
          if (z < 0) on = false;
          else if (on) g.lineTo(h + px * R, h - py * R);
          else (g.moveTo(h + px * R, h - py * R), (on = true));
        }
      };
      g.strokeStyle = 'rgba(255,255,255,.35)';
      g.lineWidth = 1;
      g.beginPath();
      GRATICULE.forEach(add);
      g.stroke();
      // Un seul tracé par couleur, puis un seul trait pour toutes les frontières.
      const paint = props.current.fill;
      const tints = palette().land;
      const tones = new Map<string, Path2D>();
      for (const land of world) {
        let path: Path2D | undefined;
        for (const ring of land.rings) {
          const away = ring.c[0] * fx + ring.c[1] * fy + ring.c[2] * fz;
          // Terre entièrement de l'autre côté.
          if (ring.reach > 0 && away < -Math.sqrt(Math.max(0, 1 - ring.reach * ring.reach))) continue;
          if (!path) {
            const tone = land.id ? paint?.(land.id) ?? tints[land.tint] : 'rgba(255,255,255,.4)';
            path = tones.get(tone);
            if (!path) tones.set(tone, (path = new Path2D()));
          }
          const p = ring.p;
          for (let i = 0; i < p.length; i += 3) {
            const a = p[i];
            const b = p[i + 1];
            const d = p[i + 2];
            let x = a * rx + b * ry;
            let y = a * ux + b * uy + d * uz;
            // Un point caché est ramené sur le bord du disque.
            if (a * fx + b * fy + d * fz < 0) {
              const k = 1 / Math.max(0.001, Math.sqrt(x * x + y * y));
              x *= k;
              y *= k;
            }
            if (i) path.lineTo(h + x * R, h - y * R);
            else path.moveTo(h + x * R, h - y * R);
          }
          path.closePath();
        }
      }
      g.strokeStyle = '#10243a';
      g.lineWidth = 0.8;
      g.lineJoin = 'round';
      tones.forEach((path, tone) => {
        g.fillStyle = tone;
        g.fill(path, 'evenodd');
        g.stroke(path);
      });
      if (paint) for (const t of SMALL) {
        const f = paint(t.id);
        if (!f || f === '#fff') continue;
        const [x, y, z] = proj(t.cap[1], t.cap[0]);
        if (z < 0) continue;
        g.beginPath();
        g.arc(h + x * R, h - y * R, 5, 0, 7);
        g.fillStyle = f;
        g.fill();
        g.stroke();
      }
      if (props.current.path) {
        g.setLineDash([7, 6]);
        g.lineWidth = 3;
        g.strokeStyle = '#d63020';
        g.beginPath();
        add(props.current.path);
        g.stroke();
        g.setLineDash([]);
      }
      g.beginPath();
      g.arc(h, h, R, 0, 7);
      g.lineWidth = 4;
      g.strokeStyle = '#10243a';
      g.stroke();
    };
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      const v = cam.current;
      // Durée écoulée, en images de 60 par seconde : même vitesse sur tous les écrans.
      const dt = last ? Math.min(3, (now - last) / 16.67) : 1;
      last = now;
      let live = v.drag;
      if (v.to && !v.drag) {
        const dl = ((v.to[0] - v.lon + 540) % 360) - 180;
        const dp = Math.max(-65, Math.min(65, v.to[1])) - v.lat;
        v.lon += dl * (calm ? 1 : 1 - 0.91 ** dt);
        v.lat += dp * (calm ? 1 : 1 - 0.91 ** dt);
        if (Math.abs(dl) + Math.abs(dp) < 0.3) v.to = null;
        live = true;
      } else if (!v.drag) {
        if (Math.abs(v.vx) + Math.abs(v.vy) > 0.02) {
          v.lon += v.vx * dt;
          v.lat = Math.max(-75, Math.min(75, v.lat + v.vy * dt));
          turns += Math.abs(v.vx) * dt;
          if (turns > 1080) unlock('spin');
          v.vx *= 0.965 ** dt;
          v.vy *= 0.94 ** dt;
          live = true;
        } else if (props.current.spin && !calm) {
          turns = 0;
          v.lon += props.current.spin * dt;
          live = true;
        }
      }
      draw();
      if (live && seen) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const go = () => void (raf ||= requestAnimationFrame(tick));
    wake.current = go;
    repaint.current = () => ((sea = ''), go());
    let lx = 0;
    let ly = 0;
    const down = (e: PointerEvent) => {
      cam.current.drag = true;
      cam.current.to = null;
      [lx, ly] = [e.clientX, e.clientY];
      c.setPointerCapture(e.pointerId);
      go();
    };
    const move = (e: PointerEvent) => {
      const v = cam.current;
      if (!v.drag) return;
      const k = 130 / c.clientWidth;
      v.vx = -(e.clientX - lx) * k;
      v.vy = (e.clientY - ly) * k;
      v.lon += v.vx;
      v.lat = Math.max(-75, Math.min(75, v.lat + v.vy));
      [lx, ly] = [e.clientX, e.clientY];
    };
    const up = () => void (cam.current.drag = false);
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) go();
    });
    io.observe(c);
    const ro = new ResizeObserver(go);
    ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return <canvas ref={ref} className={`aspect-square w-full cursor-grab touch-none active:cursor-grabbing ${className}`} role="img" aria-label={L('Globe terrestre à faire tourner', 'Globe you can spin')} data-testid="globe" />;
}
/** Arc de grand cercle entre deux pays, pour tracer une route aérienne. */
export function arc(a: string, b: string, n = 40): [number, number][] {
  const v = (id: string) => {
    const [la, lo] = BY_ID[id].cap.map((d) => d * RAD);
    return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
  };
  const [p, q] = [v(a), v(b)];
  const w = Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])) || 0.001;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const [x, y, z] = [0, 1, 2].map((k) => (Math.sin((1 - t) * w) * p[k] + Math.sin(t * w) * q[k]) / Math.sin(w));
    return [Math.atan2(y, x) / RAD, Math.asin(z) / RAD];
  });
}
