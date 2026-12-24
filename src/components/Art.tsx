import type { ModeKey } from '../lib/storage';
import { flagUrl, outline } from '../lib/world';

const K = '#10243a';
const land = (n: number) => `var(--land-${n})`;
const shape = (id: string, x: number, y: number, s: number, fill: string) => <path key={id} d={outline(id)} transform={`translate(${x} ${y}) scale(${s / 100})`} fill={fill} stroke={K} strokeWidth={100 / s} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />;
const flag = (id: string, x: number, y: number, w: number, turn = 0) => <g key={id} transform={`rotate(${turn} ${x + w / 2} ${y + w * 0.375})`}><image href={flagUrl(id)} x={x} y={y} width={w} height={w * 0.75} /><rect x={x} y={y} width={w} height={w * 0.75} fill="none" stroke={K} strokeWidth="1.5" /></g>;

/** Vignette de chaque jeu, dessinée avec les vraies formes et les vrais drapeaux. */
const ART: Record<ModeKey, () => React.ReactNode> = {
  outline: () => shape('ITA', 34, 4, 92, land(0)),
  compass: () => (
    <>
      <circle cx="80" cy="50" r="42" fill="#fff" stroke={K} strokeWidth="2" />
      <circle cx="80" cy="50" r="30" fill="#ffdd8c" /><circle cx="80" cy="50" r="20" fill="#f6963c" /><circle cx="80" cy="50" r="10" fill="#c8161d" />
      <path d="M80 8c-20 24-20 60 0 84M80 8c20 24 20 60 0 84M38 50h84" fill="none" stroke={K} strokeWidth="1.5" />
    </>
  ),
  pieces: () => (
    <>
      {flag('BRA', 32, 14, 96)}
      {[[0, 0], [1, 0], [3, 0], [0, 1], [3, 1], [2, 2], [0, 2], [3, 2]].map(([x, y]) => <rect key={`${x}${y}`} x={32 + x * 24} y={14 + y * 24} width="24" height="24" fill="rgb(var(--sea-deep))" stroke="#fff" strokeOpacity=".5" />)}
    </>
  ),
  identity: () => (
    <>
      <rect x="44" y="8" width="72" height="86" fill="#fff" stroke={K} strokeWidth="2" />
      {shape('JPN', 53, 14, 32, land(4))}
      <path d="M92 20h16M92 30h12" stroke={K} strokeWidth="3" />
      {[56, 68, 80].map((y, i) => <rect key={y} x="53" y={y} width={[54, 40, 50][i]} height="7" fill={i ? K : land(1)} />)}
    </>
  ),
  borders: () => <>{shape('FRA', 8, 26, 56, '#ffc93c')}{shape('DEU', 58, 10, 48, land(2))}{shape('POL', 100, 24, 46, '#ffc93c')}</>,
  finger: () => <>{shape('AUS', 18, 6, 84, land(0))}<path d="M92 50c0-5 7-5 7 0v14l3-1c3-1 5 1 5 3 3-2 6 0 6 3 3-1 6 1 6 4v12c0 9-5 15-14 15-7 0-10-3-14-9l-9-14c-3-5 3-9 7-5l3 4z" fill="#fff" stroke={K} strokeWidth="2.2" strokeLinejoin="round" /></>,
  pin: () => <>{shape('ESP', 28, 6, 92, land(4))}<path d="M76 52V26" stroke={K} strokeWidth="3" /><circle cx="76" cy="20" r="11" fill="#d63020" stroke={K} strokeWidth="2" /><circle cx="72.500" cy="16.500" r="3" fill="#fff" opacity=".8" /></>,
  flags: () => <>{flag('JPN', 14, 26, 56, -9)}{flag('ZAF', 50, 18, 60, 0)}{flag('CAN', 92, 26, 56, 9)}</>,
  capitals: () => (
    <g fill="#fff" stroke={K} strokeWidth="2" strokeLinejoin="round">
      <path d="M80 6v12M80 8l12 4-12 4" fill="#d63020" /><path d="M62 42a18 24 0 0 1 36 0z" fill={land(2)} /><path d="M56 42h48v10H56z" /><path d="M30 52h100v36H30z" /><path d="M24 88h112v7H24z" fill={land(0)} />
      {[42, 58, 74, 90, 106].map((x) => <path key={x} d={`M${x} 58h8v30h-8z`} fill="rgb(var(--sea-light))" />)}
    </g>
  ),
  odd: () => <>{shape('CHL', 6, 8, 40, land(1))}{shape('PER', 40, 8, 42, land(1))}{shape('NOR', 80, 46, 46, '#ffc93c')}{shape('ARG', 112, 6, 42, land(1))}</>,
  sort: () => <>{[['CHN', 90], ['BRA', 70], ['FRA', 52], ['CUB', 34]].map(([id, w], i) => <g key={id}>{flag(id as string, 20, 8 + i * 22, 25)}<rect x="52" y={10 + i * 22} width={w as number} height="14" fill={land(i)} stroke={K} strokeWidth="1.8" /></g>)}</>,
  higher: () => <><path d="M20 90V60h34v30zM106 90V24h34v66z" fill={land(1)} stroke={K} strokeWidth="2" />{flag('NZL', 23, 36, 28)}{flag('KOR', 109, 2, 28)}<path d="M80 66V34M66 47l14-14 14 14" fill="none" stroke={K} strokeWidth="6" /></>,
  tour: () => <><circle cx="80" cy="50" r="40" fill="rgb(var(--sea-light))" stroke={K} strokeWidth="2" />{shape('BRA', 52, 40, 36, land(2))}{shape('DZA', 82, 22, 30, land(0))}<path d="M28 74C50 96 118 92 132 44" fill="none" stroke="#d63020" strokeWidth="3" strokeDasharray="7 5" /><path d="m132 30 7 16-7-3-7 3z" fill="#fff" stroke={K} strokeWidth="2" /></>,
  duel: () => <>{flag('MEX', 14, 22, 60, -8)}{flag('IND', 86, 22, 60, 8)}<path d="m84 12-14 40h12l-8 36 24-46H86l10-30z" fill="#ffc93c" stroke={K} strokeWidth="2.200" strokeLinejoin="round" /></>,
};
export function Art({ mode }: { mode: ModeKey }) {
  return <svg viewBox="0 0 160 100" className="h-full w-full" aria-hidden>{ART[mode]()}</svg>;
}
