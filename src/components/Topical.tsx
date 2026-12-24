import type { Topic } from '../data/culture';

const K = '#10243a';
/** Dessins des quatre jeux de culture : un bol fumant, deux bulles, une empreinte, une guirlande. */
export function TopicArt({ topic }: { topic: Topic }) {
  const pen = { stroke: K, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  switch (topic) {
    case 'taste':
      return (
        <g {...pen}>
          <path d="M58 34c-6-7 6-11 0-19M80 30c-6-7 6-11 0-19M102 34c-6-7 6-11 0-19" fill="none" stroke="#fff" strokeWidth="4.500" />
          <ellipse cx="80" cy="50" rx="50" ry="11" fill="#e8a13c" />
          <path d="M46 49c8-6 14 4 22-2s14 5 22-1 14 4 24 1" fill="none" stroke="#fff3c4" strokeWidth="4" /><circle cx="64" cy="48" r="5" fill="#7cc576" /><path d="M88 44c8-5 16 0 15 7l-9 2z" fill="#e4483a" />
          <path d="M30 50c0 25 18 40 50 40s50-15 50-40c-10 15-90 15-100 0z" fill="#d63020" /><path d="M40 66c16 12 64 12 80 0" fill="none" stroke="#fff" strokeWidth="3" /><path d="M62 90h36l4 6H58z" fill="#a92d20" />
          <path d="M150 20 100 52M154 28l-50 28" stroke="#c98b4e" strokeWidth="4" />
        </g>
      );
    case 'hello':
      return (
        <g {...pen}>
          <path d="M14 14h76v42H50L34 72V56H14z" fill="#fff" /><path d="M28 30h46M28 41h30" strokeWidth="4.500" stroke="#d63020" />
          <path d="M70 42h76v40h-18v14l-16-14H70z" fill="#ffc93c" /><circle cx="92" cy="62" r="4" fill={K} /><circle cx="108" cy="62" r="4" fill={K} /><circle cx="124" cy="62" r="4" fill={K} />
        </g>
      );
    case 'beast':
      return (
        <g {...pen}>
          <path d="M50 40 42 12l24 12h28l24-12-8 28c6 26-8 46-30 46S44 66 50 40z" fill="#f2914a" />
          <path d="M50 40c10-3 18 4 22 20l8 26c-22 0-36-20-30-46zM110 40c-10-3-18 4-22 20l-8 26c22 0 36-20 30-46z" fill="#fff" />
          <path d="m48 20 6 10 7-5zM112 20l-6 10-7-5z" fill={K} stroke="none" /><circle cx="65" cy="48" r="4.500" fill={K} stroke="none" /><circle cx="95" cy="48" r="4.500" fill={K} stroke="none" /><path d="M72 76h16l-8 10z" fill={K} />
        </g>
      );
    default:
      return (
        <g {...pen}>
          <path d="M6 14c40 18 108 18 148 0" fill="none" stroke="#fff" strokeWidth="3" />
          {([[36, 24, '#e4483a'], [80, 28, '#ffc93c'], [124, 24, '#7cc576']] as const).map(([x, y, c]) => <g key={x}><path d={`M${x} ${y}v8`} /><path d={`M${x - 8} ${y + 8}h16v5h-16zM${x - 8} ${y + 47}h16v5h-16z`} fill={K} /><path d={`M${x - 8} ${y + 13}c-14 8-14 26 0 34h16c14-8 14-26 0-34z`} fill={c} /><path d={`M${x} ${y + 13}v34M${x - 6} ${y + 13}c-7 10-7 24 0 34M${x + 6} ${y + 13}c7 10 7 24 0 34`} fill="none" strokeWidth="1.500" /><path d={`M${x} ${y + 52}v10`} stroke="#d63020" strokeWidth="4" /></g>)}
        </g>
      );
  }
}
export const Topical = ({ topic, className = '' }: { topic: Topic; className?: string }) => <svg viewBox="0 0 160 100" className={`bg-sea-light/55 ${className}`} aria-hidden><TopicArt topic={topic} /></svg>;
