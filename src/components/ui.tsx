import { AnimatePresence, motion } from 'framer-motion';
import { Award, Bell, Download, Music, Share2, Upload, Volume2, VolumeX, Waves, X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../lib/audio';
import { exportSave, readSave, restoreSave } from '../lib/backup';
import { L, locale } from '../lib/i18n';
import { setMuted, setVolume, useMixer, type Bus } from '../lib/mixer';
import { seaWanted, setTrack, startMusic, startSea, stopMusic, stopSea, TRACKS, useMusic } from '../lib/music';
import { formatDate, hashString, msUntilMidnight, playKey } from '../lib/random';
import { onFeat, unlock, type Feat } from '../lib/storage';
import { BY_ID, COUNTRIES, flagUrl, fold, type Country } from '../lib/world';
import { Suite } from './Suite';

export const num = (n: number) => Math.round(n).toLocaleString(locale());
export const clock = (ms: number) => {
  const m = Math.max(0, Math.ceil(ms / 60_000));
  return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m} min`;
};

export function Flag({ id, className = 'h-6 w-8' }: { id: string; className?: string }) {
  return <img src={flagUrl(id)} alt="" className={`es-flag ${className}`} draggable={false} />;
}

/* ---------- Tampon encreur ---------- */
/** Cachet rond, ovale, carré ou à pans coupés. La forme et l'inclinaison dépendent du texte. */
export function Postmark({ top, main, bottom, size = 150, thunk, color = 'rgb(var(--stamp))' }: { top: string; main: string; bottom?: string; size?: number; thunk?: boolean; color?: string }) {
  const h = hashString(top + main);
  const uid = useId().replace(/:/g, '');
  const kind = h % 4;
  const turn = ((h >> 4) % 27) - 13;
  const words = main.length > (kind === 0 ? 9 : 11) && main.includes(' ') ? split(main) : [main];
  const fit = Math.min(30, (kind === 0 ? 96 : 128) / Math.max(...words.map((w) => w.length)) / 0.47);
  const frame = [
    <g key="0"><circle cx="75" cy="75" r="70" /><circle cx="75" cy="75" r="51" strokeWidth="1.5" /></g>,
    <g key="1"><ellipse cx="75" cy="75" rx="72" ry="58" /><ellipse cx="75" cy="75" rx="66" ry="52" strokeWidth="1.5" /></g>,
    <g key="2"><rect x="6" y="22" width="138" height="106" rx="7" /><path d="M6 50h138M6 101h138" strokeWidth="1.5" /></g>,
    <g key="3"><path d="M35 12h80l29 40v46l-29 40H35L6 98V52z" /><path d="M39 20h72l25 35v40l-25 35H39L14 95V55z" strokeWidth="1.5" /></g>,
  ][kind];
  const y0 = kind === 0 ? 0 : kind === 1 ? 38 : 40;
  return (
    <span className={`inline-block ${thunk ? 'es-thunk' : ''}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 150 150" width={size} height={size} style={{ color, transform: `rotate(${turn}deg)`, mixBlendMode: 'multiply' }} className="[.dark-paper_&]:!mix-blend-normal" role="img" aria-label={`${main} ${bottom ?? ''}`}>
        <defs>
          <filter id={`n${uid}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed={h % 90} />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5.5 3.9" />
            <feComposite in="SourceGraphic" operator="in" />
          </filter>
          <path id={`c${uid}`} d="M17 75a58 58 0 0 1 116 0" />
          <path id={`d${uid}`} d="M13.5 75a61.5 61.5 0 0 0 123 0" />
        </defs>
        <g filter={`url(#n${uid})`} fill="none" stroke="currentColor" strokeWidth="4">
          {frame}
          <g fill="currentColor" stroke="none" textAnchor="middle" fontFamily="'Barlow Condensed'" fontWeight="700">
            {kind === 0 ? (
              <>
                <text fontSize="15"><textPath href={`#c${uid}`} startOffset="50%">{top}</textPath></text>
                {bottom && <text fontSize="15"><textPath href={`#d${uid}`} startOffset="50%">{bottom}</textPath></text>}
              </>
            ) : (
              <>
                <text x="75" y={y0 + 2} fontSize="14.5">{top}</text>
                {bottom && <text x="75" y={kind === 1 ? 117 : 118} fontSize="14.5">{bottom}</text>}
              </>
            )}
            {words.map((w, i) => (
              <text key={i} x="75" y={75 + Math.min(fit, words.length > 1 ? 22 : 30) * 0.34 + (i - (words.length - 1) / 2) * Math.min(fit, 22) * 0.95} fontSize={Math.min(fit, words.length > 1 ? 22 : 30)} fontWeight="800">{w}</text>
            ))}
          </g>
        </g>
      </svg>
    </span>
  );
}
function split(s: string): string[] {
  const parts = s.split(' ');
  let best = 1;
  for (let i = 1; i < parts.length; i++) if (Math.abs(parts.slice(0, i).join(' ').length - s.length / 2) < Math.abs(parts.slice(0, best).join(' ').length - s.length / 2)) best = i;
  return [parts.slice(0, best).join(' '), parts.slice(best).join(' ')];
}

/* ---------- Fenêtre ---------- */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', on);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#07182a]/65" onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} className={`relative max-h-[92vh] w-full overflow-y-auto bg-paper text-ink ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b-2 border-ink-3 bg-paper px-5 py-3">
              <h2 className="text-3xl">{title}</h2>
              <button className="p-2 text-ink-2 hover:text-ink" onClick={onClose} aria-label={L('Fermer', 'Close')}><X className="h-6 w-6" /></button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------- Recherche d'un pays ---------- */
export function SearchBox({ onPick, used = [], placeholder, autoFocus, disabled }: { onPick: (c: Country) => void; used?: string[]; placeholder?: string; autoFocus?: boolean; disabled?: boolean }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const [shake, setShake] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => {
    const k = fold(q);
    if (!k) return [];
    const rate = (c: Country) => Math.min(...c.both.map((n, j) => {
      const f = fold(n);
      return f === k ? 0 : f.startsWith(k) ? 1 + j * 0.01 : f.includes(` ${k}`) ? 2 : f.includes(k) ? 3 : 9;
    }));
    return COUNTRIES.filter((c) => !used.includes(c.id)).map((c) => ({ c, r: rate(c) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r || a.c.name.localeCompare(b.c.name)).slice(0, 7).map((x) => x.c);
  }, [q, used]);
  const choose = (c?: Country) => {
    if (!c) {
      setShake(true);
      window.setTimeout(() => setShake(false), 350);
      return;
    }
    setQ('');
    setI(0);
    onPick(c);
    input.current?.focus({ preventScroll: true });
  };
  return (
    <div className={`relative z-20 ${shake ? 'es-shake' : ''}`}>
      <input
        ref={input} className="es-input" value={q} disabled={disabled} autoFocus={autoFocus && window.innerWidth > 700} placeholder={placeholder ?? L('Écris le nom d’un pays', 'Type a country name')} aria-label={L('Nom du pays', 'Country name')}
        role="combobox" aria-expanded={list.length > 0} aria-controls="country-list" autoComplete="off" spellCheck={false} data-testid="search"
        onChange={(e) => (setQ(e.target.value), setI(0))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setI((n) => Math.min(n + 1, list.length - 1)));
          else if (e.key === 'ArrowUp') (e.preventDefault(), setI((n) => Math.max(n - 1, 0)));
          else if (e.key === 'Enter' && q) (e.preventDefault(), choose(list[i]));
          else if (e.key === 'Escape') setQ('');
        }}
      />
      {q && (
        <ul id="country-list" role="listbox" className="absolute inset-x-0 top-full border-2 border-t-0 border-ink bg-paper shadow-xl">
          {list.map((c, n) => (
            <li key={c.id} role="option" aria-selected={n === i} onPointerEnter={() => setI(n)} onMouseDown={(e) => (e.preventDefault(), choose(c))} className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 text-lg ${n === i ? 'bg-paper-3' : ''}`} data-testid="search-option">
              {c.name}
            </li>
          ))}
          {!list.length && <li className="px-4 py-3 text-ink-2">{L('Aucun pays ne correspond.', 'No country matches.')}</li>}
        </ul>
      )}
    </div>
  );
}

/* ---------- Résultat ---------- */
export function Countdown() {
  const [ms, set] = useState(msUntilMidnight);
  useEffect(() => {
    const id = window.setInterval(() => set(msUntilMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const s = Math.floor(ms / 1000);
  return <span className="font-semibold tabular-nums">{[s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':')}</span>;
}
export function ResultCard({ won, title, children, points, name, grid, daily, onNext, country }: { won: boolean; title: string; children?: ReactNode; points: number; name: string; grid: string; daily: boolean; onNext: () => void; country?: Country }) {
  const [copied, setCopied] = useState(false);
  const text = `Escales, ${name}${daily ? ` ${formatDate(playKey())}` : ''}\n${grid}`;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);
  return (
    <div ref={ref} className="es-stamp" data-testid="result">
      <div className="flex flex-col items-center gap-5 p-4 text-center sm:flex-row sm:text-left">
        <Postmark thunk top={won ? L('Entrée validée', 'Entry granted') : L('À revoir', 'Try again')} main={country?.name ?? (won ? L('Bravo', 'Well done') : L('Dommage', 'Too bad'))} bottom={formatDate(playKey())} color={won ? undefined : 'rgb(var(--ink-2))'} size={164} />
        <div className="min-w-0 flex-1">
          <h2 className="text-4xl">{title}</h2>
          {children && <div className="mt-1 text-lg text-ink-2">{children}</div>}
          <p className="mt-3 text-lg font-bold">{points > 0 ? L(`+${num(points)} points et autant de miles`, `+${num(points)} points and as many miles`) : L('Aucun point cette fois', 'No points this time')}</p>
          <p className="my-3 whitespace-pre-line text-xl leading-tight tracking-wider" data-testid="share-grid">{grid}</p>
          <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
            <button className="es-btn" onClick={onNext} data-testid="next">{daily ? L('Jouer sans limite', 'Play unlimited') : L('Rejouer', 'Play again')}</button>
            <button
              className="es-btn2"
              onClick={async () => {
                sfx.click();
                try {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                } catch {
                  /* presse-papiers refusé : rien à faire */
                }
              }}
            >
              <Share2 className="h-4 w-4" /> {copied ? L('Copié', 'Copied') : L('Copier le résultat', 'Copy result')}
            </button>
          </div>
          {daily && <p className="mt-3 text-ink-2">{L('Prochain défi dans', 'Next challenge in')} <Countdown /></p>}
        </div>
      </div>
      <Suite />
    </div>
  );
}

/* ---------- Succès débloqué ---------- */
export function FeatToast() {
  const [queue, setQueue] = useState<Feat[]>([]);
  useEffect(() => onFeat((x) => setQueue((q) => [...q, x])), []);
  const cur = queue[0];
  useEffect(() => {
    if (!cur) return;
    window.setTimeout(() => sfx.bell(), 350);
    const id = window.setTimeout(() => setQueue((q) => q.slice(1)), cur.note ? 2600 : 3600);
    return () => window.clearTimeout(id);
  }, [cur]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[95] flex justify-center px-4" aria-live="polite">
      <AnimatePresence mode="wait">
        {cur && (
          <motion.div key={cur.id} initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 110 }} className="es-stamp">
            <div className="flex items-center gap-3 px-3 py-1.5">
              <Award className="h-8 w-8 text-stamp" />
              <div>
                <p className="font-head text-2xl font-bold leading-none">{cur.name}</p>
                <p className="text-ink-2">{cur.text}{!cur.note && ` ${L('+40 miles', '+40 miles')}`}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Réglages du son ---------- */
function Switch({ on, onChange, label, id }: { on: boolean; onChange: (v: boolean) => void; label: string; id: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} data-testid={id} className={`relative h-8 w-14 shrink-0 border-2 border-ink ${on ? 'bg-sun' : 'bg-paper-3'}`}>
      <span className={`absolute left-0.5 top-0.5 h-6 w-6 bg-ink transition-transform ${on ? 'translate-x-[23px]' : ''}`} />
    </button>
  );
}
export function SoundPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { muted, volumes } = useMixer();
  const music = useMusic();
  const [sea, setSea] = useState(seaWanted);
  const rows: { bus: Bus; icon: LucideIcon; name: string; note: string; on?: boolean; toggle?: (v: boolean) => void }[] = [
    { bus: 'music', icon: Music, name: L('Musique', 'Music'), note: L('Trois morceaux au choix', 'Three tracks to choose from'), on: music.on, toggle: (v) => (v ? (startMusic(), unlock('music')) : stopMusic()) },
    { bus: 'sea', icon: Waves, name: L('Bord de mer', 'Seaside'), note: L('Vagues et mouettes', 'Waves and gulls'), on: sea, toggle: (v) => (setSea(v), v ? startSea() : stopSea()) },
    { bus: 'sfx', icon: Bell, name: L('Effets', 'Effects'), note: L('Tampon, sonnette, papier', 'Rubber stamp, bell, paper') },
  ];
  return (
    <Modal open={open} onClose={onClose} title={L('Sons', 'Sound')}>
      <button className="es-btn2 w-full" onClick={() => setMuted(!muted)} data-testid="mute">{muted ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />} {muted ? L('Remettre le son', 'Turn sound back on') : L('Tout couper', 'Mute everything')}</button>
      <ul className={`mt-2 divide-y-2 divide-ink-3 ${muted ? 'opacity-50' : ''}`}>
        {rows.map((r) => (
          <li key={r.bus} className="py-4">
            <div className="flex items-center gap-3">
              <r.icon className="h-6 w-6 text-stamp" />
              <span className="flex-1"><span className="block text-lg font-bold">{r.name}</span><span className="block text-ink-2">{r.note}</span></span>
              {r.toggle && <Switch on={!!r.on} onChange={r.toggle} label={r.name} id={`switch-${r.bus}`} />}
            </div>
            <input type="range" min={0} max={100} value={Math.round(volumes[r.bus] * 100)} onChange={(e) => setVolume(r.bus, Number(e.target.value) / 100)} onPointerUp={() => r.bus === 'sfx' && sfx.correct()} aria-label={`${L('Volume', 'Volume')} : ${r.name}`} className="es-range mt-2 w-full" style={{ '--v': `${volumes[r.bus] * 100}%` } as React.CSSProperties} />
            {r.bus === 'music' && (
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {TRACKS.map((t) => (
                  <button key={t.id} aria-pressed={music.track === t.id} onClick={() => (setTrack(t.id), startMusic(), unlock('music'))} className={`border-2 p-2 text-left ${music.track === t.id ? 'border-ink bg-paper-3' : 'border-ink-3 hover:border-ink'}`} data-testid={`track-${t.id}`}>
                    <span className="block font-bold leading-tight">{t.name}</span>
                    <span className="block text-sm text-ink-2">{t.note}</span>
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/* ---------- Sauvegarde ---------- */
export function SavePanel() {
  const input = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState('');
  let n = 0;
  try {
    n = Object.keys(JSON.parse(data?.['es:visas'] ?? '{}') as object).filter((k) => BY_ID[k]).length;
  } catch {
    /* sauvegarde illisible : zéro */
  }
  return (
    <section className="es-sheet p-5">
      <h2 className="text-3xl">{L('Sauvegarde', 'Backup')}</h2>
      <p className="mt-1 text-ink-2">{L('Ta progression reste dans ce navigateur. Garde-la dans un fichier pour la retrouver sur un autre appareil.', 'Your progress stays in this browser. Keep it in a file to pick it up on another device.')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="es-btn2" onClick={() => (sfx.click(), exportSave())} data-testid="save-export"><Download className="h-4 w-4" /> {L('Enregistrer un fichier', 'Save a file')}</button>
        <button className="es-btn2" onClick={() => input.current?.click()}><Upload className="h-4 w-4" /> {L('Charger un fichier', 'Load a file')}</button>
        <input ref={input} type="file" accept="application/json,.json" className="hidden" data-testid="save-input" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setError('');
          try {
            setData(await readSave(f));
          } catch (err) {
            setError((err as Error).message);
          }
        }} />
      </div>
      {error && <p className="mt-3 font-bold text-ko" role="alert">{error}</p>}
      <Modal open={!!data} onClose={() => setData(null)} title={L('Charger cette sauvegarde ?', 'Load this save?')}>
        <p className="text-lg">{L(`Elle contient ${n} visas. Elle remplacera ta progression sur cet appareil.`, `It holds ${n} visas. It will replace your progress on this device.`)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="es-btn" onClick={() => data && restoreSave(data)} data-testid="save-confirm">{L('Remplacer ma progression', 'Replace my progress')}</button>
          <button className="es-btn2" onClick={() => setData(null)}>{L('Annuler', 'Cancel')}</button>
        </div>
      </Modal>
    </section>
  );
}
