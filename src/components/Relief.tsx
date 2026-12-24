import { FAMILIES, FEATURES, type Feature } from '../data/nature';
import { found, PATHS, PLACE } from '../lib/nature';
import { project } from '../lib/world';

export const COLOR = Object.fromEntries(FAMILIES.map((f) => [f.id, f.color])) as Record<Feature['kind'], string>;
/** Un lieu naturel sur la carte : trait pour un fleuve, surface pour le reste. */
export function Spot({ f, known, on, hit }: { f: Feature; known: boolean; on?: boolean; hit?: boolean }) {
  const d = PATHS[f.id];
  const c = on ? '#ffffff' : COLOR[f.kind];
  const river = f.kind === 'river';
  return (
    <g>
      {river && <path d={d} fill="none" stroke="#10243a" strokeWidth={on ? 7 : 5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pointerEvents="none" opacity={known ? 1 : 0.55} />}
      <path d={d} data-id={hit ? `n:${f.id}` : undefined} className={hit ? 'es-spot' : ''} fill={river ? 'none' : c} fillOpacity={known ? 0.78 : 0.22} stroke={river || !known ? c : '#10243a'} strokeWidth={river ? (on ? 4.5 : 3) : on ? 3 : 1.6} strokeDasharray={known ? undefined : '5 5'} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" pointerEvents={hit ? undefined : 'none'} />
      {hit && <path d={d} data-id={`n:${f.id}`} fill="none" stroke="transparent" strokeWidth="18" vectorEffect="non-scaling-stroke" pointerEvents="stroke" className="cursor-pointer" />}
    </g>
  );
}
export function SpotName({ f, k = 0.8 }: { f: Feature; k?: number }) {
  // Sur un fleuve, le nom se pose au milieu du plus long morceau, pas au centre du bassin.
  const r = f.kind === 'river' ? [...f.shape].sort((a, b) => b.length - a.length)[0] : null;
  const m = r ? r[Math.floor(r.length / 2)] : [PLACE[f.id].lon, PLACE[f.id].lat];
  const [x, y] = project(m[0], m[1]);
  return <text x={x} y={y + 5} textAnchor="middle" fontFamily="'Barlow Condensed'" fontWeight="700" fontSize="15" fill="#fff" stroke="#10243a" strokeWidth="4" paintOrder="stroke" style={{ transform: `scale(calc(var(--dot) * ${k}))`, transformOrigin: `${x}px ${y}px`, pointerEvents: 'none' }}>{f.name}</text>;
}
/** Tous les lieux déjà découverts, à poser sur n'importe quelle carte. */
export function Relief() {
  const own = found();
  const list = FEATURES.filter((f) => own[f.id]);
  return <g pointerEvents="none">{[...list].sort((a, b) => Number(a.kind === 'river') - Number(b.kind === 'river')).map((f) => <Spot key={f.id} f={f} known />)}{list.map((f) => <SpotName key={`t${f.id}`} f={f} k={0.62} />)}</g>;
}
