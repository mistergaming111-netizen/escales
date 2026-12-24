import { AnimatePresence, motion, Reorder } from 'framer-motion';
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Frame } from '../components/Frame';
import { Notebook } from '../components/Notebook';
import { Topical } from '../components/Topical';
import { Flag, num, ResultCard } from '../components/ui';
import type { Topic } from '../data/culture';
import type { Mode } from '../data/modes';
import { useSession } from '../hooks/useSession';
import { sfx } from '../lib/audio';
import { cultureQ, note, TOPICS } from '../lib/culture';
import { L } from '../lib/i18n';
import { dailyRng, pick, shuffle } from '../lib/random';
import { rivals } from '../lib/questions';
import { unlock } from '../lib/storage';
import { BY_ID, COUNTRIES, FAMOUS, LANDLOCKED, WITH_CAPITAL, zoneName, type Country } from '../lib/world';
import { Dots } from './MapGames';

interface Q {
  ask: string;
  big?: string;
  flag?: string;
  options: { id: string; label: string; flag?: boolean }[];
  answer: string;
  why?: string;
  /** Pays et sujet d'une question de culture. */
  of?: string;
  thing?: string;
}
type Rng = () => number;
const deal = (rng: Rng, known: Country[], all: Country[], n: number) => [...shuffle(known, rng).slice(0, Math.ceil(n * 0.6)), ...shuffle(all.filter((c) => !known.includes(c)), rng).slice(0, Math.floor(n * 0.4))];

function flagsQ(rng: Rng): Q[] {
  return deal(rng, FAMOUS, COUNTRIES, 10).map((c, i) => {
    const o = shuffle([c, ...rivals(c, COUNTRIES, rng)], rng);
    return i % 3 === 2
      ? { ask: L('Quel est le drapeau de ce pays ?', 'Which flag belongs to this country?'), big: c.name, options: o.map((x) => ({ id: x.id, label: x.name, flag: true })), answer: c.id }
      : { ask: L('À quel pays est ce drapeau ?', 'Whose flag is this?'), flag: c.id, options: o.map((x) => ({ id: x.id, label: x.name })), answer: c.id };
  });
}
function capitalsQ(rng: Rng): Q[] {
  return deal(rng, FAMOUS.filter((c) => WITH_CAPITAL.includes(c)), WITH_CAPITAL, 10).map((c, i) => {
    const o = shuffle([c, ...rivals(c, WITH_CAPITAL, rng)], rng);
    return i % 2
      ? { ask: L('De quel pays est-ce la capitale ?', 'Which country is this the capital of?'), big: c.capital, options: o.map((x) => ({ id: x.id, label: x.name })), answer: c.id }
      : { ask: L('Quelle est la capitale de ce pays ?', 'What is the capital of this country?'), big: c.name, flag: c.id, options: o.map((x) => ({ id: x.id, label: x.capital })), answer: c.id };
  });
}
function oddQ(rng: Rng): Q[] {
  const out: Q[] = [];
  const kinds = shuffle(['zone', 'lang', 'near', 'sea', 'money', 'lang', 'near', 'zone'], rng);
  const used = new Set<string>();
  for (let guard = 0; out.length < kinds.length && guard < 900; guard++) {
    const kind = kinds[out.length];
    let has: (c: Country) => boolean;
    let why: string;
    let pool = COUNTRIES.filter((c) => c.pop > 600_000);
    if (kind === 'zone') {
      const c = pick(FAMOUS, rng);
      has = (x) => x.zone === c.zone;
      why = L(`Les trois autres sont sur le même continent : ${zoneName(c.zone)}.`, `The other three share a continent: ${zoneName(c.zone)}.`);
      // Pays à cheval sur deux continents : question trop discutable.
      pool = pool.filter((x) => !['RUS', 'TUR', 'EGY', 'KAZ', 'AZE', 'GEO', 'ARM', 'CYP', 'IDN'].includes(x.id));
    } else if (kind === 'lang') {
      const l = pick(pick(FAMOUS, rng).languages, rng);
      has = (x) => x.languages.includes(l);
      why = L(`Langue commune aux trois autres : ${l}.`, `Language shared by the other three: ${l}.`);
    } else if (kind === 'near') {
      const c = pick(FAMOUS, rng);
      has = (x) => c.near.includes(x.id);
      pool = pool.filter((x) => x !== c);
      why = L(`Les trois autres ont le même voisin : ${c.name}.`, `The other three share a neighbour: ${c.name}.`);
    } else if (kind === 'sea') {
      has = (x) => LANDLOCKED.has(x.id);
      // Riverains de la Caspienne : selon les définitions, ils ont une mer ou pas.
      pool = pool.filter((x) => !['AZE', 'KAZ', 'TKM'].includes(x.id));
      why = L('Les trois autres n’ont pas d’accès à la mer.', 'The other three are landlocked.');
    } else {
      const m = pick(pick(FAMOUS, rng).currencies, rng);
      has = (x) => x.currencies.includes(m);
      why = L(`Monnaie commune aux trois autres : ${m}.`, `Currency shared by the other three: ${m}.`);
    }
    const yes = shuffle(pool.filter((c) => has(c) && !used.has(c.id)), rng).slice(0, 3);
    if (yes.length < 3) continue;
    const no = shuffle(pool.filter((c) => !has(c) && !used.has(c.id)), rng);
    // Pour les langues et monnaies, l'intrus vient du même continent : sinon la réponse saute aux yeux.
    const odd = kind === 'zone' ? no[0] : no.find((c) => c.zone === yes[0].zone) ?? no[0];
    if (!odd) continue;
    // Une autre réponse serait défendable si un des trois était seul sur son continent.
    if (kind !== 'zone' && [...yes, odd].some((c) => [...yes, odd].filter((x) => x.zone !== c.zone).length === 3)) continue;
    [...yes, odd].forEach((c) => used.add(c.id));
    out.push({ ask: L('Lequel n’a pas sa place ici ?', 'Which one doesn’t belong here?'), options: shuffle([...yes, odd], rng).map((c) => ({ id: c.id, label: c.name, flag: true })), answer: odd.id, why });
  }
  return out;
}

interface S {
  picks: string[];
  done: boolean;
}
export function QuizMode({ meta }: { meta: Mode }) {
  const g = useSession<S>(meta.key, { picks: [], done: false });
  const { s, setS } = g;
  const [show, setShow] = useState(false);
  const topic = TOPICS.includes(meta.key as Topic) ? (meta.key as Topic) : null;
  const qs = useMemo<Q[]>(() => {
    const rng = g.daily ? dailyRng(meta.key) : Math.random;
    if (topic) return cultureQ(topic, rng);
    return meta.key === 'flags' ? flagsQ(rng) : meta.key === 'capitals' ? capitalsQ(rng) : oddQ(rng);
  }, [meta.key, g.daily, g.run]);
  const n = qs.length;
  const i = Math.max(0, Math.min(n - 1, s.picks.length - (show ? 1 : 0)));
  const q = qs[i];
  const good = s.picks.filter((p, k) => p === qs[k].answer).length;
  const choose = (id: string) => {
    if (show || s.done) return;
    const picks = [...s.picks, id];
    if (id === q.answer) {
      sfx.correct();
      if (q.thing) note([q.thing]);
    } else sfx.wrong();
    setS({ picks, done: false });
    setShow(true);
  };
  const next = () => {
    setShow(false);
    if (s.picks.length < n) return sfx.paper();
    setS({ ...s, done: true });
    if (good === 10 && meta.key === 'flags') unlock('flags10');
    if (good === 10 && meta.key === 'capitals') unlock('caps10');
    if (good === 10 && topic) unlock(`${topic}10`);
    g.finish({ won: good >= n * 0.6, points: good * 10 + (good === n ? 30 : 0), found: meta.key === 'odd' ? [] : qs.filter((x, k) => s.picks[k] === x.answer).map((x) => x.of ?? x.answer), mark: good });
  };
  // Partie quittée juste après la dernière réponse : on affiche le résultat au retour.
  useEffect(() => {
    if (!s.done && !show && s.picks.length >= n) setShow(true);
  }, [s, show, n]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const k = Number(e.key) - 1;
      if (k >= 0 && k < 4 && !show && !s.done) choose(q.options[k].id);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const picked = show ? s.picks[s.picks.length - 1] : null;
  return (
    <Frame meta={meta} daily={g.daily} setDaily={(d) => (setShow(false), g.setDaily(d))}>
      {s.done ? (
        <ResultCard won={good >= n * 0.6} title={L(`${good} sur ${n}`, `${good} out of ${n}`)} points={good * 10 + (good === n ? 30 : 0)} name={meta.name} grid={s.picks.map((p, k) => (p === qs[k].answer ? '🟩' : '🟥')).join('')} daily={g.daily} onNext={() => (setShow(false), g.next())} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={`${g.run}-${i}`} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0 }} transition={{ duration: 0.16 }} className="es-stamp mx-auto max-w-3xl" data-testid="question">
            <div className="p-3 sm:p-5">
              <p className="flex justify-between gap-4 text-lg text-ink-2"><span>{q.ask}</span><span className="font-gauge text-base">{i + 1}/{n}</span></p>
              {(q.big || q.flag) && (
                <div className="my-5 flex flex-col items-center gap-4 text-center">
                  {topic && !q.flag && <Topical topic={topic} className="h-28 w-40" />}
                  {q.flag && <Flag id={q.flag} className={q.big ? 'h-16 w-[86px]' : 'h-40 w-[213px] sm:h-52 sm:w-[277px]'} />}
                  {q.big && <h2 className="text-5xl">{q.big}</h2>}
                </div>
              )}
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((o, k) => {
                  const state = !show ? '' : o.id === q.answer ? 'ok' : o.id === picked ? 'ko' : 'off';
                  return (
                    <button key={o.id} disabled={show} onClick={() => choose(o.id)} data-testid="option" data-id={o.id} className={`flex min-h-[60px] items-center gap-3 border-2 px-4 py-2.5 text-left text-lg font-semibold ${state === 'ok' ? 'border-ok bg-ok text-white' : state === 'ko' ? 'es-shake border-ko bg-ko text-white' : state === 'off' ? 'border-ink-3 opacity-50' : 'border-ink-3 hover:border-ink hover:bg-paper-2'}`}>
                      <span className="hidden font-gauge text-sm opacity-60 sm:block" aria-hidden>{k + 1}</span>
                      {o.flag && <Flag id={o.id} className={q.big && !topic ? 'h-14 w-[74px]' : 'h-8 w-11'} />}
                      <span className="flex-1">{o.flag && q.big && !topic && !show ? <span className="sr-only">{L(`Drapeau ${k + 1}`, `Flag ${k + 1}`)}</span> : o.label}</span>
                      {state === 'ok' ? <Check className="h-6 w-6" /> : state === 'ko' ? <X className="h-6 w-6" /> : null}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex min-h-[52px] flex-wrap items-center justify-between gap-3">
                <p className="max-w-lg flex-1 text-lg font-medium" aria-live="polite">{show && (topic ? `${picked === q.answer ? L('Exact.', 'Correct.') : L(`C’était ${q.options.find((o) => o.id === q.answer)!.label}.`, `It was ${q.options.find((o) => o.id === q.answer)!.label}.`)} ${q.why}` : q.why ?? (picked === q.answer ? L('Exact.', 'Correct.') : L(`C’était ${q.options.find((o) => o.id === q.answer)!.label}.`, `It was ${q.options.find((o) => o.id === q.answer)!.label}.`)))}</p>
                {show && <button className="es-btn" onClick={next} autoFocus data-testid="quiz-next">{s.picks.length < n ? L('Suivant', 'Next') : L('Voir le résultat', 'See the result')}</button>}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
      <Dots n={n} marks={s.picks.map((p, k) => p === qs[k].answer)} />
      {topic && <Notebook topic={topic} />}
    </Frame>
  );
}

/* ---------- Dans l'ordre ---------- */
interface O {
  order: string[];
  tries: string[][];
  done: boolean;
}
const RULES = [
  { id: 'pop', name: L('Du plus peuplé au moins peuplé', 'Most to least populous'), of: (c: Country) => c.pop, show: (c: Country) => L(`${num(c.pop)} habitants`, `${num(c.pop)} people`), gap: 1.12 },
  { id: 'area', name: L('Du plus grand au plus petit', 'Largest to smallest'), of: (c: Country) => c.area, show: (c: Country) => `${num(c.area)} km²`, gap: 1.12 },
  { id: 'north', name: L('Du nord au sud, selon la capitale', 'North to south, by capital'), of: (c: Country) => c.cap[0] + 100, show: (c: Country) => `${c.capital}, ${Math.abs(c.cap[0]).toFixed(1)}° ${c.cap[0] >= 0 ? 'N' : 'S'}`, gap: 1.02 },
  { id: 'near', name: L('Du plus de voisins au moins de voisins', 'Most to fewest neighbours'), of: (c: Country) => c.near.length + 0.01, show: (c: Country) => L(`${c.near.length} voisins`, `${c.near.length} neighbours`), gap: 1.05 },
];
export function SortMode({ meta }: { meta: Mode }) {
  const g = useSession<O>('sort', { order: [], tries: [], done: false });
  const { s, setS } = g;
  const { rule, start, goal } = useMemo(() => {
    const rng = g.daily ? dailyRng('sort') : Math.random;
    const r = pick(RULES, rng);
    for (;;) {
      const five = shuffle(r.id === 'near' ? FAMOUS.filter((c) => c.near.length < 10) : FAMOUS, rng).slice(0, 5);
      const right = [...five].sort((a, b) => r.of(b) - r.of(a));
      if (right.every((c, i) => !i || r.of(right[i - 1]) / r.of(c) > r.gap) && five.some((c, i) => c !== right[i])) return { rule: r, start: five.map((c) => c.id), goal: right.map((c) => c.id) };
    }
  }, [g.daily, g.run]);
  const order = s.order.length ? s.order : start;
  const last = s.tries[s.tries.length - 1];
  const won = !!last && last.every((x, i) => x === goal[i]);
  const set = (o: string[]) => !s.done && setS({ ...s, order: o });
  const move = (i: number, d: number) => {
    const o = [...order];
    [o[i], o[i + d]] = [o[i + d], o[i]];
    sfx.paper();
    set(o);
  };
  const check = () => {
    const tries = [...s.tries, order];
    const ok = order.every((x, i) => x === goal[i]);
    const done = ok || tries.length === 3;
    setS({ order, tries, done });
    if (!done) return sfx.wrong();
    g.finish({ won: ok, points: ok ? [0, 110, 80, 55][tries.length] : 0, found: ok ? goal : [] });
  };
  const same = last && order.every((x, i) => x === last[i]);
  return (
    <Frame meta={meta} daily={g.daily} setDaily={g.setDaily}>
      <div className="es-stamp mx-auto max-w-2xl">
        <div className="p-3 sm:p-5">
          <h2 className="mb-4 text-3xl" data-testid="sort-rule">{rule.name}</h2>
          <Reorder.Group axis="y" values={order} onReorder={set} className="space-y-2">
            {order.map((id, i) => {
              const right = last && last[i] === id && goal[i] === id;
              return (
                <Reorder.Item key={id} value={id} drag={s.done ? false : 'y'} className={`flex touch-none items-center gap-3 border-2 bg-paper px-3 py-2.5 ${right ? 'border-ok' : 'border-ink-3'} ${s.done ? '' : 'cursor-grab active:cursor-grabbing'}`} data-testid="sort-item" data-id={id}>
                  <span className="w-6 text-center font-gauge">{i + 1}</span>
                  <Flag id={id} className="h-8 w-11" />
                  <span className="min-w-0 flex-1"><span className="block text-lg font-semibold leading-tight">{BY_ID[id].name}</span>{s.done && <span className="block text-ink-2">{rule.show(BY_ID[id])}</span>}</span>
                  {right && <Check className="h-6 w-6 text-ok" aria-label={L('Bien placé', 'Correct place')} />}
                  {!s.done && <span className="flex">
                    <button className="p-2 disabled:opacity-20" disabled={!i} onClick={() => move(i, -1)} aria-label={L(`Monter ${BY_ID[id].name}`, `Move ${BY_ID[id].name} up`)}><ArrowUp className="h-5 w-5" /></button>
                    <button className="p-2 disabled:opacity-20" disabled={i === 4} onClick={() => move(i, 1)} aria-label={L(`Descendre ${BY_ID[id].name}`, `Move ${BY_ID[id].name} down`)}><ArrowDown className="h-5 w-5" /></button>
                  </span>}
                </Reorder.Item>
              );
            })}
          </Reorder.Group>
          {!s.done && <div className="mt-5 flex items-center justify-between gap-4"><p className="text-ink-2">{L(`Essai ${s.tries.length + 1} sur 3`, `Try ${s.tries.length + 1} of 3`)}</p><button className="es-btn" onClick={check} disabled={!!same} data-testid="sort-check">{L('Valider l’ordre', 'Check the order')}</button></div>}
        </div>
      </div>
      {s.done && <div className="mt-5"><ResultCard won={won} title={won ? L('Tout est en ordre', 'All in order') : L('Presque', 'Almost')} points={won ? [0, 110, 80, 55][s.tries.length] : 0} name={meta.name} grid={s.tries.map((t) => t.map((x, i) => (x === goal[i] ? '🟩' : '⬛')).join('')).join('\n')} daily={g.daily} onNext={g.next}>{!won && <>{L('Le bon ordre :', 'The right order:')} {goal.map((x) => BY_ID[x].name).join(', ')}.</>}</ResultCard></div>}
    </Frame>
  );
}
