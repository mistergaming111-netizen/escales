import { Check, HelpCircle, Lock, Minus, Plus, RotateCcw, Star } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Choice } from '../components/Choice';
import { clock, Modal, Postmark } from '../components/ui';
import type { Mode } from '../data/modes';
import { DEP, DEPS, FAR, REG, REGIONS } from '../data/france';
import { sfx } from '../lib/audio';
import { close, shut } from '../lib/conquest';
import { annex, depAsk, franceIncome, golden, lost, reach, regionDone, regionOf, relearn, start, TOPIC, TOPICS, won, type DepAsk, type Topic, type Won } from '../lib/france';
import { L, locale } from '../lib/i18n';
import { useStore } from '../lib/storage';
import { Till } from './Conquest';

const FOG = 'rgb(var(--sea-deep))';
const [GREEN, GOLD, OPEN] = ['#7cc576', '#ffc93c', 'rgb(var(--sea-light))'];
const dec = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
/** Petite couronne : trop petite sur la carte, elle a sa loupe. */
const RING = ['75', '92', '93', '94'];
const LOUPE = { x: -345, y: 20, s: 300, k: 6.2 };
const BOX = { x: -360, y: -14, w: 1392, h: 1010 };
const FRESH = '0 0 0 0';

export function FranceMode({ meta }: { meta: Mode }) {
  useStore(5000);
  const own = won();
  const n = Object.keys(own).length;
  const [help, setHelp] = useState(false);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:pt-10">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 text-white">
        <div className="max-w-xl"><h1 className="text-5xl leading-none sm:text-6xl">{meta.name}</h1><p className="mt-2 text-lg text-white/90">{n ? L(`${n} ${n > 1 ? 'départements' : 'département'} sur 101, ${dec(franceIncome())} miles par heure.`, `${n} of 101 departments, ${dec(franceIncome())} miles an hour.`) : meta.text}</p></div>
        <div className="flex items-stretch gap-2">{n > 0 && <Till />}<button className="es-onsea !px-3" onClick={() => setHelp(true)} aria-label={L('Règles du jeu', 'Rules')} title={L('Règles du jeu', 'Rules')}><HelpCircle className="h-5 w-5" /></button></div>
      </header>
      <Board own={own} />
      <Modal open={help} onClose={() => setHelp(false)} title={meta.name}><ul className="space-y-3 text-lg">{meta.help.map((h) => <li key={h}>{h}</li>)}</ul></Modal>
    </section>
  );
}

function Board({ own }: { own: Record<string, Won> }) {
  const n = Object.keys(own).length;
  const [sel, setSel] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [play, setPlay] = useState<{ code: string; topic?: Topic } | null>(null);
  const [reg, setReg] = useState<string | null>(null);
  const [find, setFind] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const sign = Object.keys(own).join();
  const edge = useMemo(() => reach(own), [sign]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (code: string, move = false) => {
    sfx.paper();
    setSel(code);
    setReg(null);
    if (move) setFocus(code);
    if (window.innerWidth < 1024) window.setTimeout(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  };
  const wander = () => {
    const open = [...edge].filter((c) => !shut(`dep:${c}`));
    const from = DEP[sel && own[sel] ? sel : Object.keys(own).slice(-1)[0]];
    const next = (open.length ? open : [...edge]).sort((a, b) => Math.hypot(DEP[a].at[0] - from.at[0], DEP[a].at[1] - from.at[1]) - Math.hypot(DEP[b].at[0] - from.at[0], DEP[b].at[1] - from.at[1]))[0];
    if (next) choose(next, true);
  };
  const fill = (c: string) => (own[c] ? (golden(own[c]) ? GOLD : GREEN) : edge.has(c) ? OPEN : FOG);
  const list = find.trim() ? DEPS.filter((d) => `${d.code} ${d.name}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(find.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())).slice(0, 6) : ['59', '75', '69', '33', '35', '13'].map((c) => DEP[c]);
  const d = sel ? DEP[sel] : null;
  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        <div>
          <FranceMap fill={fill} own={own} edge={edge} sel={sel} lit={reg} focus={focus} onPick={(c) => (n ? choose(c) : undefined)} />
          {n > 0 && <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-white">{([[GREEN, L('Gagné', 'Won'), Object.values(own).filter((w) => !golden(w)).length], [GOLD, L('En or', 'Gold'), Object.values(own).filter(golden).length], [OPEN, L('À portée', 'Within reach'), edge.size]] as const).map(([c, t, k]) => <li key={t} className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-[#10243a]" style={{ background: c }} /> {t} <span className="font-gauge">{k}</span></li>)}</ul>}
        </div>
        <div ref={panel} className="es-sheet scroll-mt-20 p-5" data-testid="fr-panel">
          {!n ? (
            <>
              <h2 className="text-4xl">{L('D’où pars-tu ?', 'Where do you start?')}</h2>
              <p className="mb-4 mt-2 text-lg text-ink-2">{L('Choisis ton premier département. Les autres se gagnent de voisin en voisin.', 'Pick your first department. The rest are won neighbour by neighbour.')}</p>
              <input className="es-input" value={find} onChange={(e) => setFind(e.target.value)} placeholder={L('Un nom ou un numéro', 'A name or a number')} aria-label={L('Chercher un département', 'Search for a department')} autoComplete="off" />
              <div className="mt-4 grid grid-cols-2 gap-2">{list.map((x) => <button key={x.code} onClick={() => (sfx.conquer(), start(x.code), setSel(x.code), setFocus(x.code))} className="flex items-center gap-2.5 border-2 border-ink-3 px-3 py-2.5 text-left font-semibold leading-tight hover:border-ink" data-testid="fr-start"><Plate code={x.code} /> {x.name}</button>)}</div>
            </>
          ) : !d ? (
            <>
              <h2 className="text-4xl">{edge.size ? L('Prochaine étape', 'Next stop') : L('La France entière', 'All of France')}</h2>
              <p className="mt-2 text-lg text-ink-2">{edge.size ? L('Touche un département clair pour le tenter, ou un des tiens pour le passer en or.', 'Tap a light department to try it, or one of yours to take it to gold.') : L('Les 101 départements sont à toi. Passe-les tous en or.', 'All 101 departments are yours. Take them all to gold.')}</p>
              {edge.size > 0 && <button className="es-btn mt-5 w-full" onClick={wander} data-testid="fr-wander">{L('Aller au plus proche', 'Go to the nearest one')}</button>}
            </>
          ) : own[d.code] ? (
            <>
              <div className="flex items-center gap-4"><Plate code={d.code} big /><div><h2 className="text-3xl leading-none">{d.name}</h2><p className="mt-1 text-lg text-ink-2">{REG[d.reg].name}</p></div></div>
              <p className="mt-4 text-lg">{own[d.code].miss.includes('town') ? L('Sa préfecture reste à apprendre.', 'You still have to learn its main town.') : L(`Préfecture : ${d.town}.`, `Main town: ${d.town}.`)}</p>
              <ul className="mt-3 space-y-2">{TOPICS.map((t) => { const ok = !own[d.code].miss.includes(t); const wait = shut(`dep:${d.code}:${t}`); return <li key={t}><button disabled={ok || wait > 0} onClick={() => (sfx.click(), setPlay({ code: d.code, topic: t }))} data-testid={`fr-${t}`} className={`flex w-full items-center gap-2 border-2 px-3 py-2 text-left font-semibold ${ok ? 'border-ok bg-ok text-white' : wait ? 'border-ink-3 text-ink-2' : 'border-ink-3 hover:border-ink'}`}>{ok ? <Check className="h-5 w-5" /> : wait ? <Lock className="h-4 w-4" /> : <Star className="h-4 w-4 text-stamp" />}<span className="flex-1">{TOPIC[t]}</span>{wait > 0 && clock(wait)}</button></li>; })}</ul>
              <p className="mt-3 text-ink-2">{golden(own[d.code]) ? L('Tout est su : il rapporte le double.', 'You know it all: it earns double.') : L('Les trois réussis, il passe en or et rapporte le double.', 'With all three, it turns gold and earns double.')}</p>
              {edge.size > 0 && <button className="es-btn mt-4 w-full" onClick={wander}>{L('Continuer la route', 'Continue the journey')}</button>}
            </>
          ) : edge.has(d.code) ? (
            <Unknown key={d.code} code={d.code} onNext={edge.size > 1 ? wander : null} onGo={() => (sfx.click(), setPlay({ code: d.code }))} />
          ) : (
            <>
              <h2 className="text-4xl">{L('Trop loin', 'Too far')}</h2>
              <p className="mt-2 text-lg text-ink-2">{FAR[d.code] && !d.near.some((x) => own[x]) ? L(`On y va en avion ou en bateau. Il faut ${FAR[d.code]} départements pour ouvrir la liaison : tu en as ${n}.`, `You get there by plane or by boat. The link opens at ${FAR[d.code]} departments: you have ${n}.`) : L('Gagne d’abord un de ses voisins.', 'Win one of its neighbours first.')}</p>
              {edge.size > 0 && <button className="es-btn mt-5 w-full" onClick={wander}>{L('Aller au plus proche', 'Go to the nearest one')}</button>}
            </>
          )}
        </div>
      </div>
      {n > 0 && (
        <>
          <h2 className="mb-3 mt-9 text-4xl text-white">{L('Les 18 régions', 'The 18 regions')}</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {REGIONS.map((r) => {
              const all = regionOf(r.id);
              const got = all.filter((x) => own[x.code]).length;
              const full = regionDone(r.id, own);
              return <li key={r.id}><button className={`h-full w-full bg-paper p-3 text-left text-ink hover:bg-paper-2 ${reg === r.id ? 'outline outline-4 outline-[#ffc93c]' : ''}`} onClick={() => (sfx.click(), setReg(reg === r.id ? null : r.id))}><span className="flex items-baseline justify-between gap-3"><b className="text-lg leading-tight">{r.name}</b><span className="font-gauge">{got}/{all.length}</span></span><span className="mt-1.5 block h-2 bg-paper-3"><span className="block h-full" style={{ width: `${(got / all.length) * 100}%`, background: full ? GOLD : GREEN }} /></span><span className="mt-1.5 block text-ink-2">{full ? L(`Goûté sur place : ${r.treat}.`, `Tasted on the spot: ${r.treat}.`) : L('Spécialité à découvrir une fois la région complète.', 'Complete the region to discover its speciality.')}</span></button></li>;
            })}
          </ul>
        </>
      )}
      <Modal open={!!play} onClose={() => setPlay(null)} title={!play ? '' : play.topic ? DEP[play.code].name : L('Épreuve du département', 'Department trial')} wide>
        {play && (play.topic ? <Again key={play.code + play.topic} code={play.code} topic={play.topic} onClose={() => setPlay(null)} /> : <Trial key={play.code} code={play.code} onClose={() => (setPlay(null), setFocus(play.code))} />)}
      </Modal>
    </>
  );
}

/** Bout de plaque d'immatriculation : le numéro du département sur fond bleu. */
const Plate = ({ code, big }: { code: string; big?: boolean }) => <span className={`flex shrink-0 items-center justify-center rounded bg-[#1d4fa3] font-head font-extrabold text-white ${big ? 'h-14 w-16 text-3xl' : 'h-7 w-9 text-lg'}`}>{code}</span>;

function Unknown({ code, onGo, onNext }: { code: string; onGo: () => void; onNext: (() => void) | null }) {
  useStore(1000);
  const wait = shut(`dep:${code}`);
  return (
    <>
      <h2 className="text-4xl">{L('Quel est ce département ?', 'Which department is this?')}</h2>
      <p className="mt-2 text-lg text-ink-2">{L('Son nom, son numéro, sa préfecture : deux bonnes réponses sur trois suffisent. Avec trois, il passe directement en or.', 'Its name, its number, its main town: two right answers out of three are enough. All three take it straight to gold.')}</p>
      <button className="es-btn mt-5 w-full" disabled={wait > 0} onClick={onGo} data-testid="fr-trial">{wait ? L(`À retenter dans ${clock(wait)}`, `Try again in ${clock(wait)}`) : L('Tenter ma chance', 'Give it a go')}</button>
      {wait > 0 && onNext && <button className="es-btn2 mt-3 w-full" onClick={onNext} data-testid="fr-other">{L('Essayer un autre département', 'Try another department')}</button>}
    </>
  );
}
function Ask({ q, step, onDone }: { q: DepAsk; step?: string; onDone: (ok: boolean) => void }) {
  const spot = q.topic === 'spot' && <div className="w-full"><FranceMap still fill={(c) => (c === q.code ? GOLD : OPEN)} own={{}} edge={new Set()} sel={q.code} lit={null} focus={q.code} onPick={() => undefined} /></div>;
  return <Choice ask={q.ask} big={q.big} view={spot || undefined} options={q.options} answer={q.answer} back={q.back} step={step} onDone={onDone} />;
}
function Trial({ code, onClose }: { code: string; onClose: () => void }) {
  const qs = useMemo(() => TOPICS.map((t) => depAsk(t, code)), [code]);
  const [marks, setMarks] = useState<boolean[]>([]);
  const step = (ok: boolean) => {
    const m = [...marks, ok];
    setMarks(m);
    if (m.length < 3) return;
    if (m.filter(Boolean).length >= 2) (annex(code, TOPICS.filter((_, i) => !m[i])), sfx.conquer());
    else (lost(code), sfx.defeat());
  };
  if (marks.length < 3) return <Ask key={marks.length} q={qs[marks.length]} step={`${marks.length + 1}/3`} onDone={step} />;
  const good = marks.filter(Boolean).length;
  const d = DEP[code];
  return (
    <div className="flex flex-col items-center text-center" data-testid="fr-end">
      <Postmark thunk top={good >= 2 ? d.code : L('Raté', 'Missed')} main={d.name} size={180} color={good >= 2 ? undefined : 'rgb(var(--ink-2))'} />
      <h3 className="mt-3 text-4xl">{good === 3 ? L('En or du premier coup', 'Gold on the first try') : good === 2 ? L('Département gagné', 'Department won') : L('Il t’échappe encore', 'It slips away this time')}</h3>
      <p className="mt-2 max-w-md text-lg text-ink-2">{L(`${d.name}, numéro ${d.code}, préfecture ${d.town}, région ${REG[d.reg].name}.`, `${d.name}, number ${d.code}, main town ${d.town}, region ${REG[d.reg].name}.`)}</p>
      <button className="es-btn mt-5" onClick={onClose} autoFocus data-testid="fr-close">{L('Retour à la carte', 'Back to the map')}</button>
    </div>
  );
}
function Again({ code, topic, onClose }: { code: string; topic: Topic; onClose: () => void }) {
  const q = useMemo(() => depAsk(topic, code), [code, topic]);
  return <Ask q={q} onDone={(ok) => { if (ok) { relearn(code, topic); if (golden(won()[code])) sfx.conquer(); } else close(`dep:${code}:${topic}`); onClose(); }} />;
}

/** Carte des départements : glisser, molette, pincement ou boutons. `still` : simple vignette. */
function FranceMap({ fill, own, edge, sel, lit, focus, onPick, still }: { fill: (c: string) => string; own: Record<string, Won>; edge: Set<string>; sel: string | null; lit: string | null; focus: string | null; onPick: (c: string) => void; still?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const view = useRef({ ...BOX });
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const apply = useCallback(() => {
    const v = view.current;
    v.w = Math.min(BOX.w, Math.max(BOX.w / 9, v.w));
    v.h = (v.w * BOX.h) / BOX.w;
    v.x = Math.min(BOX.x + BOX.w - v.w, Math.max(BOX.x, v.x));
    v.y = Math.min(BOX.y + BOX.h - v.h, Math.max(BOX.y, v.y));
    svg.current?.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    svg.current?.style.setProperty('--dot', String((v.w / BOX.w) ** 0.8));
  }, []);
  const at = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(svg.current!.getScreenCTM()!.inverse());
  const zoom = useCallback((f: number, cx?: number, cy?: number) => {
    const r = svg.current!.getBoundingClientRect();
    const p = at(cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2);
    const v = view.current;
    const w = Math.min(BOX.w, Math.max(BOX.w / 9, v.w / f));
    v.x = p.x - ((p.x - v.x) * w) / v.w;
    v.y = p.y - ((p.y - v.y) * w) / v.w;
    v.w = w;
    apply();
  }, [apply]);
  useEffect(() => {
    if (focus) {
      const w = still ? (RING.includes(focus) ? 190 : 720) : Math.min(view.current.w, window.innerWidth < 640 ? 520 : 760);
      const [x, y] = DEP[focus].at;
      view.current = { x: x - w / 2, y: y - (w * BOX.h) / BOX.w / 2, w, h: 0 };
    }
    apply();
  }, [focus, apply, still]);
  useEffect(() => {
    const el = svg.current!;
    const wheel = (e: WheelEvent) => (e.preventDefault(), zoom(e.deltaY < 0 ? 1.22 : 1 / 1.22, e.clientX, e.clientY));
    if (!still) el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoom, still]);
  const show = still ? DEPS.filter((d) => (d.code.length === 3) === (sel?.length === 3)) : DEPS;
  const land = (c: string) => <path key={c} d={DEP[c].d} data-id={c} className={still ? '' : 'es-land'} fill={fill(c)} stroke={own[c] || edge.has(c) || still ? '#10243a' : 'rgb(var(--sea))'} strokeWidth="1.200" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
  const mark = (c: string, x: number, y: number, k = 1) => {
    const text = own[c] ? c : edge.has(c) ? '?' : '';
    return text && <text key={`t${c}`} x={x} y={y + 9} textAnchor="middle" fontFamily="'Barlow Condensed'" fontWeight="800" fontSize="28" fill={own[c] ? '#10243a' : '#fff'} stroke={own[c] ? 'none' : '#10243a'} strokeWidth="5" paintOrder="stroke" style={{ transform: `scale(calc(var(--dot) * ${k}))`, transformOrigin: `${x}px ${y}px`, pointerEvents: 'none' }}>{text}</text>;
  };
  const [px, py] = DEP['75'].at;
  const [ox, oy] = [LOUPE.x + LOUPE.s / 2 - px * LOUPE.k, LOUPE.y + LOUPE.s / 2 - py * LOUPE.k - 14];
  return (
    <div className="relative overflow-hidden border-2 border-[#10243a]" style={{ background: 'rgb(var(--sea))' }}>
      <svg
        ref={svg} viewBox={still ? FRESH : undefined} className={`block w-full select-none ${still ? '' : 'touch-none'}`} style={{ aspectRatio: `${BOX.w} / ${BOX.h}`, maxHeight: still ? 300 : undefined }} data-testid="fr-map"
        onPointerDown={(e) => { if (still) return; pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.current.size === 1) moved.current = 0; }}
        onPointerMove={(e) => {
          const p = pts.current.get(e.pointerId);
          if (!p) return;
          const o = [...pts.current].find(([k]) => k !== e.pointerId)?.[1];
          if (o) {
            zoom(Math.hypot(e.clientX - o.x, e.clientY - o.y) / Math.max(1, Math.hypot(p.x - o.x, p.y - o.y)), (e.clientX + o.x) / 2, (e.clientY + o.y) / 2);
            moved.current = 99;
          } else if ((moved.current += Math.hypot(e.clientX - p.x, e.clientY - p.y)) > 7) {
            svg.current!.setPointerCapture(e.pointerId);
            const [a, b] = [at(p.x, p.y), at(e.clientX, e.clientY)];
            view.current.x -= b.x - a.x;
            view.current.y -= b.y - a.y;
            apply();
          }
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerUp={(e) => pts.current.delete(e.pointerId)}
        onPointerCancel={(e) => pts.current.delete(e.pointerId)}
        onClick={(e) => { const c = (e.target as SVGElement).dataset?.id; if (c && moved.current <= 7) onPick(c); }}
      >
        {!still && <path d="M-352 540H-62V990" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
        {show.map((d) => land(d.code))}
        {!still && (
          <g>
            <path d={`M${LOUPE.x + LOUPE.s} ${LOUPE.y + LOUPE.s * 0.7}L${px} ${py}`} stroke="#fff" strokeOpacity=".55" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <rect x={LOUPE.x} y={LOUPE.y} width={LOUPE.s} height={LOUPE.s * 0.86} fill="rgb(var(--sea-deep))" stroke="#fff" strokeOpacity=".7" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <g transform={`translate(${ox} ${oy}) scale(${LOUPE.k})`}>{RING.map(land)}</g>
            {RING.map((c) => mark(c, DEP[c].at[0] * LOUPE.k + ox, DEP[c].at[1] * LOUPE.k + oy))}
          </g>
        )}
        {lit && regionOf(lit).map((d) => <path key={`l${d.code}`} d={d.d} fill="#fff" fillOpacity=".3" stroke="#ffc93c" strokeWidth="3" vectorEffect="non-scaling-stroke" pointerEvents="none" />)}
        {sel && !still && <path d={DEP[sel].d} fill="none" stroke="rgb(var(--sun))" strokeWidth="4" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
        {show.filter((d) => !RING.includes(d.code)).map((d) => mark(d.code, d.at[0], d.at[1], ['90', '95', '91', '78'].includes(d.code) ? 0.6 : 0.8))}
      </svg>
      {!still && <div className="absolute right-2 top-2 flex flex-col gap-1">{([[Plus, () => zoom(1.6), L('Zoomer', 'Zoom in')], [Minus, () => zoom(1 / 1.6), L('Dézoomer', 'Zoom out')], [RotateCcw, () => ((view.current = { ...BOX }), apply()), L('Voir toute la carte', 'See the whole map')]] as const).map(([I, fn, t]) => <button key={t} onClick={fn} aria-label={t} title={t} className="border-2 border-[#10243a] bg-white p-1.5 text-[#10243a] hover:bg-[#ffc93c]"><I className="h-5 w-5" /></button>)}</div>}
    </div>
  );
}
