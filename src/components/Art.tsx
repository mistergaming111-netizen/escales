import type { ModeKey } from '../lib/storage';
import { flagUrl, outline } from '../lib/world';
import { Aircraft } from './Aircraft';
import { TopicArt } from './Topical';

const K = '#10243a';
const land = (n: number) => `var(--land-${n})`;
const shape = (id: string, x: number, y: number, s: number, fill: string) => <path key={id} d={outline(id)} transform={`translate(${x} ${y}) scale(${s / 100})`} fill={fill} stroke={K} strokeWidth={100 / s} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />;
const flag = (id: string, x: number, y: number, w: number, turn = 0) => <g key={id} transform={`rotate(${turn} ${x + w / 2} ${y + w * 0.375})`}><image href={flagUrl(id)} x={x} y={y} width={w} height={w * 0.75} /><rect x={x} y={y} width={w} height={w * 0.75} fill="none" stroke={K} strokeWidth="1.5" /></g>;

/** Vignette de chaque jeu, dessinée avec les vraies formes et les vrais drapeaux. */
const ART: Record<ModeKey, () => React.ReactNode> = {
  conquest: () => (
    <>
      <g fill="rgb(var(--sea-deep))" stroke="rgb(var(--sea))" strokeWidth="1">{(['ESP', 'ITA', 'GBR'] as const).map((id, i) => <path key={id} d={outline(id)} transform={`translate(${[14, 96, 28][i]} ${[52, 44, -4][i]}) scale(${[0.48, 0.5, 0.5][i]})`} />)}</g>
      {shape('FRA', 52, 20, 58, '#7cc576')}
      <path d="M80 50V22l20 7-20 8" fill="#d63020" stroke={K} strokeWidth="2" strokeLinejoin="round" />
      {[[37, 84], [121, 72], [52, 24]].map(([x, y]) => <text key={x} x={x} y={y} textAnchor="middle" fontFamily="'Barlow Condensed'" fontWeight="800" fontSize="24" fill="#ffc93c" stroke={K} strokeWidth="4" paintOrder="stroke">?</text>)}
    </>
  ),
  trek: () => (
    <>
      {shape('NPL', 6, 34, 68, land(0))}{shape('MNG', 78, -8, 74, land(2))}
      <path d="M40 72C60 84 74 52 92 48S112 36 118 30" fill="none" stroke="#d63020" strokeWidth="3" strokeDasharray="7 5" />
      <path d="M22 78 40 48l18 30z" fill="#ffc93c" stroke={K} strokeWidth="2" strokeLinejoin="round" /><path d="M34 78l6-16 6 16z" fill={K} />
      <circle cx="120" cy="76" r="17" fill="#fff" stroke={K} strokeWidth="2.400" /><path d="m120 63 5 13h-10z" fill="#d63020" stroke={K} strokeWidth="1.500" /><path d="m120 89 5-13h-10z" fill="#c4d0dc" stroke={K} strokeWidth="1.500" />
    </>
  ),
  boss: () => (
    <>
      <circle cx="80" cy="50" r="42" fill="#ffc93c" stroke={K} strokeWidth="2.400" />
      <path d="M80 50 116 26c14 22 6 50-14 63z" fill="#e8a81f" stroke={K} strokeWidth="2" />
      <path d="M80 50 118 24C104 2 64 2 47 22 28 44 36 80 62 90c14 6 30 5 42 0L90 70l4-8z" fill="#c22a1c" stroke={K} strokeWidth="2.400" strokeLinejoin="round" />
      {shape('ZAF', 56, 24, 46, '#e35a48')}
    </>
  ),
  friend: () => (
    <>
      <g transform="rotate(-8 50 52)">{flag('SEN', 14, 24, 62)}</g><g transform="rotate(8 110 52)">{flag('SWE', 84, 24, 62)}</g>
      <circle cx="80" cy="52" r="19" fill="#fff" stroke={K} strokeWidth="2.400" /><path d="M75 57l10-10M77 45l3-3a6 6 0 0 1 9 9l-3 3M83 59l-3 3a6 6 0 0 1-9-9l3-3" fill="none" stroke="#d63020" strokeWidth="3.600" strokeLinecap="round" />
    </>
  ),
  airline: () => (
    <>
      {shape('MAR', 2, 44, 46, land(4))}{shape('GRC', 104, 2, 48, land(2))}
      <path d="M30 66C52 26 84 14 124 26" fill="none" stroke="#fff" strokeWidth="2.600" strokeDasharray="6 5" /><circle cx="30" cy="66" r="4.500" fill="#fff" stroke={K} strokeWidth="2" /><circle cx="124" cy="26" r="4.500" fill="#fff" stroke={K} strokeWidth="2" />
      <g transform="translate(78 42) rotate(-26) scale(1.850)"><Aircraft k="wide" color="#d63020" /></g>
    </>
  ),
  france: () => <>{shape('FRA', 34, 2, 94, '#7cc576')}<g transform="rotate(-7 80 50)"><rect x="56" y="36" width="48" height="28" rx="4" fill="#1d4fa3" stroke={K} strokeWidth="2.400" /><text x="80" y="57" textAnchor="middle" fontFamily="'Barlow Condensed'" fontWeight="800" fontSize="22" fill="#fff">63</text></g></>,
  nature: () => (
    <g stroke={K} strokeWidth="2.400" strokeLinejoin="round">
      <path d="M0 74 44 20l22 26 22-34 60 62z" fill="#e07a4f" /><path d="m30 37 14-17 14 17-7 5-7-6-7 7zM76 31l12-19 17 18-8 6-9-7-7 6z" fill="#fff" />
      <path d="M0 74h160v26H0z" fill="#7cc576" /><path d="M76 74c22 6-26 10 4 15 20 3 10 8 2 11h44c6-6 8-12-16-16-22-4 0-6-12-10z" fill="#8fdcff" />
    </g>
  ),
  ghost: () => <><path d="M10 30h42M4 42h34M14 70h36M22 82h40" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" /><g transform="translate(104 32) scale(1.900)" opacity=".55"><Aircraft k="hopper" color="#c4d0dc" /></g><g transform="translate(88 72) scale(1.900)"><Aircraft k="hopper" color="#d63020" /></g></>,
  taste: () => <TopicArt topic="taste" />,
  hello: () => <TopicArt topic="hello" />,
  beast: () => <TopicArt topic="beast" />,
  feast: () => <TopicArt topic="feast" />,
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
