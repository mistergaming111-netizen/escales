import { memo, type ReactNode } from 'react';
import { PIECES } from '../data/monuments';

/* Vingt monuments dessinés en aplats, à la façon d'une affiche de voyage. */
const K = '#10243a';
const row = (xs: number[], f: (x: number, i: number) => ReactNode) => <>{xs.map((x, i) => <g key={i}>{f(x, i)}</g>)}</>;
const seq = (a: number, step: number, n: number) => Array.from({ length: n }, (_, i) => a + i * step);
interface Scene {
  sky: string;
  ground: string;
  /** Hauteur du sol. */
  y: number;
  art: ReactNode;
}
const SCENES: Record<string, Scene> = {
  FRA: { sky: '#f7b9a0', ground: '#7fae6b', y: 86, art: (
    <>
      <path d="M50 8v8" />
      <path d="M48 16h4l3 28 5 18 12 26H60c0-9-4-13-10-13s-10 4-10 13H28l12-26 5-18z" fill="#8a5a3c" />
      <path d="M43 44h14v5H43zM37 63h26v5H37z" fill="#b57a50" />
      <path d="M46 30l8 6M54 30l-8 6M42 52l16 9M58 52l-16 9M34 80l6-9M66 80l-6-9" strokeWidth="1.1" />
    </>) },
  ITA: { sky: '#8fd0ea', ground: '#d7b06b', y: 82, art: (
    <>
      <path d="M8 84V44c0-4 10-9 26-11l4 3 5-4h22c16 1 27 7 27 12v40z" fill="#e8c794" />
      <path d="M65 32c16 1 27 7 27 12v4c-8-5-17-7-27-7z" fill="#cfa568" />
      <path d="M8 58h84M8 71h84M9 46c14-6 30-7 56-6" />
      {row(seq(13, 9.6, 8), (x) => <><path d={`M${x} 56v-6a2.6 2.6 0 0 1 5.200 0v6z`} fill="#7b4c2f" /><path d={`M${x} 70v-7a2.6 2.6 0 0 1 5.200 0v7z`} fill="#7b4c2f" /><path d={`M${x} 84v-8a2.6 2.6 0 0 1 5.200 0v8z`} fill="#7b4c2f" /></>)}
    </>) },
  GRC: { sky: '#63b4e4', ground: '#c9b88a', y: 80, art: (
    <>
      <path d="M12 40 50 20l38 20z" fill="#f7efdc" /><path d="M28 37l22-12 22 12z" fill="#d8c79f" />
      <path d="M12 40h76v6H12zM8 80h84v5H8zM11 75h78v5H11z" fill="#f7efdc" />
      {row(seq(15, 10.6, 7), (x) => <><path d={`M${x} 46h7v29h-7z`} fill="#fff8e8" /><path d={`M${x + 2.3} 48v26M${x + 4.700} 48v26`} strokeWidth=".7" /></>)}
    </>) },
  GBR: { sky: '#c9d6e6', ground: '#4f86a8', y: 84, art: (
    <>
      <path d="M58 62h34v26H58z" fill="#c79a55" />{row(seq(61, 7.6, 4), (x) => <path d={`M${x} 68h4v14h-4zM${x + 2} 62v-6`} fill="#7b5a2c" />)}
      <path d="M36 40h22v48H36z" fill="#d8ad65" /><path d="M34 24h26v18H34z" fill="#e6c27e" /><path d="M36 24l5-9h12l5 9z" fill="#5b7a6a" /><path d="M42 15l5-11 5 11z" fill="#5b7a6a" />
      <circle cx="47" cy="33" r="7" fill="#fff" /><path d="M47 33v-5M47 33l4 2" strokeWidth="1.500" />
      <path d="M41 46v38M47 46v38M53 46v38" strokeWidth=".9" />
    </>) },
  DEU: { sky: '#ffd98f', ground: '#b9b2a4', y: 84, art: (
    <>
      <path d="M12 38h76v9H12zM18 30h64v8H18z" fill="#e7cf9c" /><path d="M36 24h28v6H36z" fill="#d8b978" />
      {row([14, 26.5, 39, 55, 67.500, 80], (x) => <path d={`M${x} 47h6v38h-6z`} fill="#f3e0b5" />)}
      <path d="M8 85h84v4H8z" fill="#e7cf9c" />
      <path d="M40 24c0-5 3-7 6-7l-1-4 4 3h7c4 0 6 3 6 8" fill="#4d8f7c" /><path d="M54 16V7M51 9h6" /><circle cx="42" cy="22" r="2.500" fill="#4d8f7c" />
    </>) },
  NLD: { sky: '#9fd6ee', ground: '#74b35f', y: 76, art: (
    <>
      <path d="M0 84h100v16H0z" fill="#5b9fc9" />
      <path d="M40 84l5-36h14l5 36z" fill="#a4583c" /><path d="M43 48c0-8 4-12 9-12s9 4 9 12z" fill="#5d3b2c" />
      <path d="M48 84V73h8v11z" fill="#fff" /><path d="M49 56h6v7h-6z" fill="#ffe28a" />
      <g fill="#fff"><path d="M52 44 28 16l6-4 20 30zM54 43 80 18l4 6-28 21zM53 46l25 25-6 5-21-28zM51 45 24 68l-4-6 29-19z" /></g>
      <path d="M31 14l22 30 25 29M82 21 53 44 22 65" /><circle cx="52.500" cy="44" r="3" fill="#ffc93c" />
      {row(seq(4, 12, 9), (x, i) => <><path d={`M${x + 3} 92v-6`} /><circle cx={x + 3} cy="85" r="2.600" fill={['#e4483a', '#ffc93c', '#e98bb0'][i % 3]} /></>)}
    </>) },
  RUS: { sky: '#bfe0f2', ground: '#d9dee6', y: 86, art: (
    <>
      <path d="M18 88V62h12v26zM70 88V62h12v26zM31 88V56h12v32zM57 88V56h12v32z" fill="#c8543c" />
      <path d="M42 88V46l8-20 8 20v42z" fill="#d9694b" /><path d="M44 88V72a6 6 0 0 1 12 0v16z" fill="#fff" />
      <path d="M50 26c-6-4-6-8 0-14 6 6 6 10 0 14z" fill="#ffc93c" /><path d="M50 12V5M47.500 8h5" />
      <path d="M24 62c-9-5-9-11 0-19 9 8 9 14 0 19z" fill="#3f8f5f" /><path d="M76 62c-9-5-9-11 0-19 9 8 9 14 0 19z" fill="#3a78c2" />
      <path d="M37 56c-8-5-8-11 0-18 8 7 8 13 0 18z" fill="#ffc93c" /><path d="M63 56c-8-5-8-11 0-18 8 7 8 13 0 18z" fill="#d63020" />
      <path d="M18 54c4 3 9 3 12 0M18 50c4 3 9 3 12 0M76 43c-5 7-5 13 0 19M37 38c-4 7-4 12 0 18M37 38c4 7 4 12 0 18M58 50c3 3 8 3 11 0M58 46c3 3 7 3 10 0" stroke="#fff" strokeWidth="1.300" />
      <path d="M24 43v-5M76 43v-5M37 38v-5M63 38v-5M34 64h6v8h-6zM60 64h6v8h-6zM21 68h6v8h-6zM73 68h6v8h-6z" fill="#fff" />
    </>) },
  EGY: { sky: '#ffcf7d', ground: '#e8b15c', y: 80, art: (
    <>
      <circle cx="78" cy="22" r="9" fill="#f2703f" />
      <path d="M58 82 80 46l22 36z" fill="#f0c274" /><path d="M80 46l22 36H86z" fill="#b97b3a" />
      <path d="M2 84 40 24l38 60z" fill="#f6d28b" /><path d="M40 24l38 60H52z" fill="#c4873f" />
      <path d="M40 24l-6 10 5 3 3-2 5 4z" fill="#fff3d3" />
      <path d="M17 62h28M10 73h39M25 48h16" strokeWidth=".9" /><path d="M0 92c20-6 40 4 60-2s30 0 40-2" fill="none" />
    </>) },
  MLI: { sky: '#8ecbe8', ground: '#dba968', y: 84, art: (
    <>
      <path d="M6 86V54h88v32z" fill="#c98549" />
      {row([18, 43, 68], (x) => <><path d={`M${x} 86V34l3-8h8l3 8v52z`} fill="#dc9a5a" /><path d={`M${x + 7} 26v-7`} /><circle cx={x + 7} cy="18" r="2" fill="#fff" />{[42, 52, 62].map((y) => <path key={y} d={`M${x + 1} ${y}h3M${x + 5.500} ${y}h3M${x + 10} ${y}h3`} strokeWidth="2.200" />)}<path d={`M${x + 4.500} 86V74h5v12z`} fill="#5d3620" /></>)}
      {row([8, 34, 59, 84], (x) => <path d={`M${x} 54l3-6 3 6z`} fill="#dc9a5a" />)}
    </>) },
  MDG: { sky: '#ffa877', ground: '#b8623c', y: 82, art: (
    <>
      <circle cx="50" cy="66" r="15" fill="#ffe08a" />
      {row([[18, 1], [82, 1], [40, 0.56], [62, 0.5]].map((_, i) => i), (_, i) => {
        const [x, s] = [[18, 1], [82, 1], [40, 0.56], [62, 0.5]][i];
        return <g transform={`translate(${x} 86) scale(${s})`}><path d="M-9 0c3-20 2-38 0-54h18c-2 16-3 34 0 54z" fill="#9c6b52" /><path d="M-7-52c-6-4-12-4-14-9M-3-54c-2-6-6-8-8-13M3-54c2-6 6-8 8-13M7-52c6-4 12-4 14-9M0-54v-14" fill="none" strokeWidth="2.600" /><g fill="#5f8f4a"><ellipse cx="-20" cy="-63" rx="8" ry="4.500" /><ellipse cx="-9" cy="-70" rx="8" ry="4.500" /><ellipse cx="8" cy="-71" rx="9" ry="4.500" /><ellipse cx="20" cy="-63" rx="8" ry="4.500" /></g></g>;
      })}
      <path d="M42 100l5-14h6l5 14z" fill="#e39a63" />
    </>) },
  IND: { sky: '#f9c6d3', ground: '#6bab73', y: 80, art: (
    <>
      <path d="M8 76h84v7H8z" fill="#f1e8e0" /><path d="M24 48h52v28H24z" fill="#fffaf4" />
      <path d="M50 14c-3 6-15 10-15 21 0 6 3 9 5 11h20c2-2 5-5 5-11 0-11-12-15-15-21z" fill="#fffaf4" /><path d="M50 14V7" /><path d="M38 44h24v4H38z" fill="#f1e8e0" />
      <path d="M41 76V58c0-5 5-7 9-10 4 3 9 5 9 10v18z" fill="#e6d3c8" /><path d="M45 76V62c0-4 3-5 5-7 2 2 5 3 5 7v14z" fill="#6d5a68" />
      {row([27, 65], (x) => <><path d={`M${x} 60c0-3 2-4 4-5 2 1 4 2 4 5v5h-8zM${x} 75v-5h8v5z`} fill="#6d5a68" /><path d={`M${x} 48c0-5 2-6 4-9 2 3 4 4 4 9z`} fill="#fffaf4" /></>)}
      {row([11, 84], (x) => <><path d={`M${x} 76V30h5v46z`} fill="#fffaf4" /><path d={`M${x - 1} 30c0-4 2-5 3.500-7 1.500 2 3.500 3 3.500 7zM${x - 1} 46h7M${x - 1} 60h7`} fill="#fffaf4" /></>)}
      <path d="M36 88h28v8H36z" fill="#7cc4e8" />
    </>) },
  CHN: { sky: '#bfe3c9', ground: '#5c9b5a', y: 70, art: (
    <>
      <path d="M0 62 22 36l18 20 22-32 38 44v32H0z" fill="#86bd77" /><path d="M0 78c24-16 40 4 60-10s30-14 40-10v42H0z" fill="#5c9b5a" />
      <path d="M-2 92c18-4 22-18 38-20s22 4 34-6 12-24 26-30l4 9c-10 6-12 18-24 28s-24 4-36 7-20 18-42 21z" fill="#dcc08d" />
      <path d="M-2 92c18-4 22-18 38-20s22 4 34-6 12-24 26-30" fill="none" strokeWidth="3" strokeDasharray="2.500 2.500" />
      <path d="M30 82V60h16v22z" fill="#e9d2a4" /><path d="M28 60v-5h4v3h4v-3h4v3h4v-3h4v5z" fill="#e9d2a4" /><path d="M35 75v-7a3 3 0 0 1 6 0v7z" fill="#5b4327" />
      <path d="M76 56V40h12v16z" fill="#e9d2a4" /><path d="M75 40v-4h3v2h3v-2h3v2h3v-2h2v4z" fill="#e9d2a4" />
    </>) },
  JPN: { sky: '#ffd4c4', ground: '#4e9cc4', y: 72, art: (
    <>
      <path d="M0 74 26 52l14 10 18-24 42 36z" fill="#8fb3a1" /><circle cx="72" cy="26" r="11" fill="#e4483a" />
      <path d="M28 36h6v50h-6zM66 36h6v50h-6z" fill="#e2502f" /><path d="M20 44h60v5H20zM47 34h6v10h-6z" fill="#e2502f" />
      <path d="M12 24c22 6 54 6 76 0l-3 9c-20 4-50 4-70 0z" fill="#33405c" /><path d="M16 33c20 4 48 4 68 0v4c-20 3-48 3-68 0z" fill="#e2502f" />
      <path d="M22 86V62h4v24zM74 86V62h4v24zM20 66h16M64 66h16" fill="#e2502f" />
      <path d="M6 86h22M36 90h30M72 87h22M16 95h20M56 96h26" stroke="#fff" strokeWidth="1.800" />
    </>) },
  KHM: { sky: '#ffb871', ground: '#4f8f86', y: 78, art: (
    <>
      <path d="M8 80V66h84v14z" fill="#9b8468" /><path d="M20 66V54h60v12z" fill="#b39a7a" />
      {row([[50, 14, 1.150], [30, 32, 0.85], [70, 32, 0.85], [14, 46, 0.62], [86, 46, 0.62]].map((_, i) => i), (_, i) => {
        const [x, y, s] = [[14, 46, 0.62], [86, 46, 0.62], [30, 32, 0.85], [70, 32, 0.85], [50, 14, 1.150]][i];
        return <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 0c2 5 7 9 8 17s2 13 2 24h-20c0-11 1-16 2-24S-2 5 0 0z" fill="#c9ae8a" /><path d="M-6 12H6M-8 20H8M-9 29H9" strokeWidth="1" /><path d="M-3 41V33h6v8z" fill="#4b3a2b" /></g>;
      })}
      {row(seq(12, 8, 10), (x) => <path d={`M${x} 80v-9h4v9z`} fill="#4b3a2b" />)}
      <path d="M20 88h60M30 93h40" stroke="#fff" strokeWidth="1.600" />
    </>) },
  JOR: { sky: '#d9694b', ground: '#e8a878', y: 86, art: (
    <>
      <path d="M0 0h100v100H0z" fill="#d57a55" stroke="none" /><path d="M0 0h16l6 40-8 60H0zM100 0H84l-6 40 8 60h14z" fill="#a34d34" />
      <path d="M20 88V46h60v42z" fill="#eda37b" /><path d="M20 46 50 36l30 10z" fill="#f5b891" />
      {row([23, 32, 42, 53, 63, 72], (x) => <path d={`M${x} 48h5v38h-5z`} fill="#f9c8a4" />)}
      <path d="M44 88V62h12v26z" fill="#4a231b" />
      <path d="M22 36V20h10v16zM68 36V20h10v16z" fill="#f5b891" /><path d="M20 20l7-6 7 6zM66 20l7-6 7 6z" fill="#eda37b" />
      <path d="M41 38V20h18v18z" fill="#f5b891" /><path d="M39 20 50 9l11 11z" fill="#eda37b" /><circle cx="50" cy="8" r="3" fill="#f9c8a4" /><path d="M47 38V26h6v12z" fill="#a34d34" />
      <path d="M16 88h68v5H16z" fill="#f5b891" />
    </>) },
  USA: { sky: '#a9d9f0', ground: '#3f86ad', y: 86, art: (
    <>
      <path d="M22 88l4-8h48l4 8z" fill="#7fae6b" /><path d="M34 80V64h32v16z" fill="#d9c49a" /><path d="M31 64h38v-4H31zM38 80v-9h6v9zM56 80v-9h6v9z" fill="#b99b69" />
      <path d="M40 60c0-14 3-24 5-30h11c3 8 5 18 5 30z" fill="#5fae98" /><path d="M46 60c0-12 1-20 3-28M55 60c0-10-1-18-3-26" />
      <path d="M46 34 35 14l4-2 13 19z" fill="#7cc4ae" /><path d="M33 13h7l-1 3h-5z" fill="#d9a441" /><path d="M36.500 12c-3-3-1-5 0-8 2 3 4 5 0 8z" fill="#ffc93c" />
      <path d="M55 34c6 2 9 6 9 10l-9 2z" fill="#7cc4ae" /><path d="M58 38l8-2 2 12-8 2z" fill="#d9c49a" />
      <circle cx="51" cy="24" r="5" fill="#7cc4ae" /><path d="M45 21h12M46 20l-4-4M49 19l-2-6M52 19l1-6M55 20l4-5" />
    </>) },
  MEX: { sky: '#7fcbe6', ground: '#86b85c', y: 82, art: (
    <>
      <circle cx="82" cy="18" r="8" fill="#ffc93c" />
      <path d="M6 84l7-9h74l7 9zM15 75l6-9h58l6 9zM23 66l6-9h42l6 9zM31 57l5-8h28l5 8zM37 49l4-7h18l4 7z" fill="#e3cf9d" />
      <path d="M41 42V28h18v14z" fill="#f0dfb4" /><path d="M39 28h22v-4H39zM47 42V33h6v9z" fill="#b59a62" />
      <path d="M43 84l3-42h8l3 42z" fill="#c9b07a" />{row(seq(48, 5.500, 7), (y) => <path d={`M44 ${y}h12`} strokeWidth="1" />)}
    </>) },
  BRA: { sky: '#8fd3ef', ground: '#3d8d5a', y: 74, art: (
    <>
      <path d="M0 78c10-3 14-22 24-22s10 14 22 16 22-24 32-24 12 20 22 24v28H0z" fill="#5fae72" /><path d="M30 100c4-16 12-22 20-22s16 6 20 22z" fill="#2f7549" />
      <path d="M43 82V72h14v10z" fill="#c9cfd6" /><path d="M43 74c1-16 2-22 2-34h10c0 12 1 18 2 34z" fill="#f4f6f8" /><path d="M8 32c14-1 26-2 42-2s28 1 42 2v5c-10 0-20 2-28 6H36c-8-4-18-6-28-6z" fill="#f4f6f8" />
      <circle cx="50" cy="23" r="5.500" fill="#f4f6f8" /><path d="M48 46c-1 10-1 18-1 27M53 46c1 10 1 18 1 27" strokeWidth="1" />
    </>) },
  CHL: { sky: '#b5dcf0', ground: '#7aa758', y: 82, art: (
    <>
      <path d="M0 74h100v10H0z" fill="#4a8fbd" />
      {row([0, 1, 2], (i) => {
        const [x, y, s] = [[22, 88, 0.72], [78, 88, 0.72], [50, 92, 1]][i];
        return <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-19 0c0-10 4-14 6-16l-1-8c-2-14-1-32 3-38h22c4 6 5 24 3 38l-1 8c2 2 6 6 6 16z" fill="#8d8a86" /><path d="M-11-62h22l2 12h-26z" fill="#a5a19b" /><path d="M-13-50h26l-1 5h-24z" fill="#5f5c59" /><path d="M-4-48 -6-30h12l-2-18z" fill="#a5a19b" /><path d="M-6-22H6M-10-14c6 4 14 4 20 0" /><path d="M-13-46v16M13-46v16" strokeWidth="3" /></g>;
      })}
    </>) },
  AUS: { sky: '#9ad8f0', ground: '#2f7fae', y: 80, art: (
    <>
      <path d="M0 58c20-22 60-28 100-10v4C60 34 22 42 4 62z" fill="#7b8794" />
      <path d="M8 82V72h84v10z" fill="#d9b894" /><path d="M8 77h84" />
      <path d="M14 72c0-16 8-26 18-30 2 12 0 22-4 30zM26 72c0-22 10-36 26-42 3 16-1 32-8 42zM42 72c2-18 12-30 26-34 1 14-3 26-10 34z" fill="#fff" />
      <path d="M58 72c4-14 14-22 28-24-1 12-7 20-14 24z" fill="#eef3f7" /><path d="M32 42c-3 10-4 20-4 30M52 30c-6 12-9 26-8 42M68 38c-6 10-9 20-10 34M86 48c-7 6-12 14-14 24" />
      <path d="M10 90h26M44 93h30M66 88h24" stroke="#fff" strokeWidth="1.800" />
    </>) },
};

/** Six morceaux inégaux : deux colonnes, trois rangs, aux bords brisés. */
const CUT = [
  'M0 0H54L46 12 53 22 47 35H28L16 30 0 36Z', 'M54 0H100V31L84 37 70 30 47 35 53 22 46 12Z',
  'M0 36 16 30 28 35H47L55 48 45 57 50 68 30 63 14 70 0 65Z', 'M47 35 70 30 84 37 100 31V66L82 71 66 64 50 68 45 57 55 48Z',
  'M0 65 14 70 30 63 50 68 44 80 54 90 48 100H0Z', 'M50 68 66 64 82 71 100 66V100H48L54 90 44 80Z',
];
const Full = memo(function Full({ id }: { id: string }) {
  const s = SCENES[id];
  return (
    <>
      <path d="M0 0h100v100H0z" fill={s.sky} />
      <path d={`M0 ${s.y}h100v${100 - s.y}H0z`} fill={s.ground} />
      <g stroke={K} strokeWidth="1.400" strokeLinejoin="round" strokeLinecap="round">{s.art}</g>
    </>
  );
});
export function MonumentArt({ id, className = '' }: { id: string; className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} aria-hidden><Full id={id} /></svg>;
}
/** Monument en chantier : seuls les morceaux gagnés sont en couleur, le reste est un plan bleu. */
export function MonumentPuzzle({ id, got, className = '' }: { id: string; got: number[]; className?: string }) {
  if (got.length >= PIECES) return <MonumentArt id={id} className={className} />;
  const uid = `cut-${id}-${got.join('')}`;
  const s = SCENES[id];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d="M0 0h100v100H0z" fill="#1d5f98" />
      <path d="M20 0v100M40 0v100M60 0v100M80 0v100M0 20h100M0 40h100M0 60h100M0 80h100" stroke="#fff" strokeOpacity=".16" strokeWidth=".6" />
      <g className="es-plan" strokeWidth="1" strokeLinejoin="round" opacity=".55">{s.art}</g>
      <clipPath id={uid}>{got.map((i) => <path key={i} d={CUT[i]} />)}</clipPath>
      <g clipPath={`url(#${uid})`}><Full id={id} /></g>
      <g fill="none" stroke="#fff" strokeWidth=".9" strokeDasharray="2.500 2">{CUT.map((d) => <path key={d} d={d} />)}</g>
    </svg>
  );
}
/** Petite silhouette pour la carte : le monument sans son décor. */
export const MonumentIcon = memo(function MonumentIcon({ id }: { id: string }) {
  return (
    <>
      <circle cx="50" cy="50" r="50" fill={SCENES[id].sky} stroke={K} strokeWidth="5" />
      <clipPath id={`mi-${id}`}><circle cx="50" cy="50" r="48" /></clipPath>
      <g clipPath={`url(#mi-${id})`}><path d={`M0 ${SCENES[id].y}h100v40H0z`} fill={SCENES[id].ground} /><g stroke={K} strokeWidth="1.800" strokeLinejoin="round" transform="translate(9 8) scale(.82)">{SCENES[id].art}</g></g>
    </>
  );
});
