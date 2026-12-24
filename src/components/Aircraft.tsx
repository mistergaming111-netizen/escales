import { CRAFT } from '../lib/airline';

/** Avion vu de dessus, nez à droite, centré sur 0,0. */
export function Aircraft({ k, color }: { k: string; color: string }) {
  const pen = { stroke: '#10243a', strokeWidth: 1.3, strokeLinejoin: 'round' as const };
  const both = (el: JSX.Element) => <>{el}<g transform="scale(1 -1)">{el}</g></>;
  const spots = k === 'giant' ? [6, 10] : k === 'wide' ? [7.5] : k === 'hopper' ? [5.5] : [];
  return (
    <g {...pen}>
      {k === 'prop' ? both(<><path d="M5-1.500 4-14H-1L-2-1.500z" fill={color} /><path d="M7.500-10v6" strokeWidth="1.800" fill="none" /><path d="M1-8.300h5.500v2.600H1z" fill="#fff" /></>) : both(<path d="M5-2-3.500-15h-4L-4-2z" fill={color} />)}
      {spots.map((y) => <g key={y}>{both(<rect x={2.500 - y * 0.68} y={-y - 1.300} width="5" height="2.600" rx="1.200" fill="#fff" />)}</g>)}
      {both(<path d="M-10-1.200-14-6.500h-3l1.500 5.300z" fill={color} />)}
      <path d="M15 0c0-2-3.500-3-7-3h-19l-6 2v2l6 2H8c3.500 0 7-1 7-3z" fill="#fff" />
      <path d="M11.500-1.700q1.400 1.700 0 3.400" fill="none" />
      <path d="M-17.500 0h7" strokeWidth="2.200" stroke={color === '#ffffff' ? '#10243a' : color} />
    </g>
  );
}
export const AircraftPic = ({ k, color, className = '' }: { k: string; color: string; className?: string }) => <svg viewBox="-24 -17 48 34" className={className} aria-hidden><g transform={`rotate(-14) scale(${0.72 + CRAFT[k].size * 0.24})`}><Aircraft k={k} color={color} /></g></svg>;
