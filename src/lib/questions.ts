import { L } from './i18n';
import { shuffle } from './random';
import { BY_ID, citiesOf, COUNTRIES, distance, DRAWABLE, FAMOUS, gap, WITH_CAPITAL, type Country } from './world';

/* Moteur commun aux épreuves, examens, sceaux, expéditions et défis entre amis. */
export type Rng = () => number;
export type Kind = 'flag' | 'flagOf' | 'cap' | 'capOf' | 'shape' | 'shapeOf' | 'spot' | 'near' | 'closest' | 'city' | 'cityOf' | 'money';
export interface Option {
  id: string;
  label: string;
  show?: 'flag' | 'shape';
}
export interface Ask {
  kind: Kind;
  /** Pays sur lequel porte la question. */
  of: string;
  ask: string;
  big?: string;
  flag?: string;
  shape?: string;
  spot?: string;
  options: Option[];
  answer: string;
}

/** Paires de drapeaux que rien ne distingue à l'écran. */
const SAME = [['TCD', 'ROU'], ['IDN', 'MCO'], ['NLD', 'LUX']];
const alike = (a: string, b: string) => SAME.some((p) => p.includes(a) && p.includes(b));
export function rivals(c: Country, pool: Country[], rng: Rng, n = 3): Country[] {
  const ok = pool.filter((x) => x !== c && !alike(x.id, c.id));
  const close = shuffle(ok.filter((x) => x.zone === c.zone), rng).slice(0, n - 1);
  return [...close, ...shuffle(ok.filter((x) => !close.includes(x)), rng)].slice(0, n).filter((x, i, a) => !a.slice(0, i).some((y) => alike(x.id, y.id)));
}

const CAPITAL = new Set(WITH_CAPITAL.map((c) => c.id));
const DRAWN = new Set(DRAWABLE.map((c) => c.id));
const money = (c: Country) => c.currencies.join(', ');
const cached = new Map<string, [string, number][]>();
/** Les autres pays, du plus proche au plus lointain, frontière à frontière. */
export function byGap(id: string): [string, number][] {
  let l = cached.get(id);
  if (!l) {
    const c = BY_ID[id];
    // Un premier tri par les centres évite de mesurer tous les contours.
    const near = COUNTRIES.filter((x) => x.id !== id).sort((a, b) => distance(a.at, c.at) - distance(b.at, c.at)).slice(0, 45);
    l = near.map((x): [string, number] => [x.id, gap(id, x.id)]).sort((a, b) => a[1] - b[1]);
    cached.set(id, l);
  }
  return l;
}
export function kindsFor(id: string): Kind[] {
  const c = BY_ID[id];
  const l: Kind[] = ['flag', 'flagOf', 'spot', 'money'];
  if (CAPITAL.has(id)) l.push('cap', 'capOf');
  if (DRAWN.has(id)) l.push('shape', 'shapeOf');
  if (c.near.length) l.push('near');
  else l.push('closest');
  if (citiesOf(id).length) l.push('city', 'cityOf');
  return l;
}

/** Une question sur un pays donné. `n` réponses proposées ; `hard` : toutes du même coin du monde. */
export function ask(kind: Kind, id: string, rng: Rng = Math.random, n = 4, hard = false): Ask {
  const c = BY_ID[id];
  const foes = (ok: (x: Country) => boolean) => {
    const pool = COUNTRIES.filter((x) => x !== c && !alike(x.id, id) && ok(x));
    const same = shuffle(pool.filter((x) => x.zone === c.zone), rng);
    const rest = shuffle(pool.filter((x) => x.zone !== c.zone), rng);
    const list = [...same.slice(0, hard ? n - 1 : n - 2), ...rest, ...same.slice(hard ? n - 1 : n - 2)];
    return list.filter((x, i) => !list.slice(0, i).some((y) => alike(x.id, y.id))).slice(0, n - 1);
  };
  const mix = (list: Country[], label: (x: Country) => string, show?: Option['show']): Option[] => shuffle([c, ...list], rng).map((x) => ({ id: x.id, label: label(x), show }));
  const name = (x: Country) => x.name;
  const base = { kind, of: id, answer: id };
  switch (kind) {
    case 'flag':
      return { ...base, ask: L('Quel est le drapeau de ce pays ?', 'Which flag belongs to this country?'), big: c.name, options: mix(foes(() => true), name, 'flag') };
    case 'flagOf':
      return { ...base, ask: L('À quel pays est ce drapeau ?', 'Whose flag is this?'), flag: id, options: mix(foes(() => true), name) };
    case 'cap':
      return { ...base, ask: L('Quelle est la capitale de ce pays ?', 'What is the capital of this country?'), big: c.name, options: mix(foes((x) => CAPITAL.has(x.id)), (x) => x.capital) };
    case 'capOf':
      return { ...base, ask: L('De quel pays est-ce la capitale ?', 'Which country is this the capital of?'), big: c.capital, options: mix(foes((x) => CAPITAL.has(x.id)), name) };
    case 'shape':
      return { ...base, ask: L('Quel est le contour de ce pays ?', 'Which outline is this country?'), big: c.name, options: mix(foes((x) => DRAWN.has(x.id)), name, 'shape') };
    case 'shapeOf':
      return { ...base, ask: L('Quel pays a cette forme ?', 'Which country has this shape?'), shape: id, options: mix(foes((x) => DRAWN.has(x.id)), name) };
    case 'spot': {
      const close = shuffle(byGap(id).slice(0, hard ? 7 : 12), rng).slice(0, n - 1).map(([x]) => BY_ID[x]);
      return { ...base, ask: L('Quel est ce pays sur la carte ?', 'Which country is this on the map?'), spot: id, options: mix(close, name) };
    }
    case 'near': {
      const right = shuffle(c.near, rng)[0];
      const wrong = shuffle(byGap(id).filter(([x, d]) => d > 0 && !c.near.includes(x)).slice(0, hard ? 9 : 18), rng).slice(0, n - 1).map(([x]) => x);
      return { ...base, answer: right, ask: L('Lequel de ces pays est son voisin ?', 'Which of these countries borders it?'), big: c.name, options: shuffle([right, ...wrong], rng).map((x) => ({ id: x, label: BY_ID[x].name, show: 'flag' })) };
    }
    case 'closest': {
      const l = byGap(id);
      const [right, d] = l[0];
      const wrong = shuffle(l.filter(([, k]) => k > d * 1.5 + 80).slice(0, hard ? 9 : 18), rng).slice(0, n - 1).map(([x]) => x);
      return { ...base, answer: right, ask: L('Quel pays est le plus proche de ses côtes ?', 'Which country is closest to its shores?'), big: c.name, options: shuffle([right, ...wrong], rng).map((x) => ({ id: x, label: BY_ID[x].name, show: 'flag' })) };
    }
    case 'city': {
      const town = shuffle(citiesOf(id), rng)[0];
      const taken = new Set([town.id]);
      const wrong = foes((x) => citiesOf(x.id).length > 0).map((x) => {
        const t = shuffle(citiesOf(x.id).filter((y) => !taken.has(y.id)), rng)[0];
        if (t) taken.add(t.id);
        return t && { id: x.id, label: t.name };
      }).filter(Boolean) as Option[];
      return { ...base, ask: L('Laquelle de ces villes est dans ce pays ?', 'Which of these cities is in this country?'), big: c.name, options: shuffle([{ id, label: town.name }, ...wrong], rng) };
    }
    case 'cityOf': {
      const town = shuffle(citiesOf(id), rng)[0];
      return { ...base, ask: L('Dans quel pays est cette ville ?', 'Which country is this city in?'), big: town.name, options: mix(foes(() => true), name) };
    }
    default: {
      const seen = new Set([money(c)]);
      const list = foes((x) => !x.currencies.some((m) => c.currencies.includes(m)) && !seen.has(money(x)) && !!seen.add(money(x)));
      return { ...base, ask: L('Quelle est la monnaie de ce pays ?', 'What is the currency of this country?'), big: c.name, options: mix(list, money) };
    }
  }
}
export const FEEDBACK = (q: Ask) => {
  const o = q.options.find((x) => x.id === q.answer)!;
  return L(`C’était ${o.label}.`, `It was ${o.label}.`);
};
/** Tirage d'un pays selon la difficulté : 0 connus, 1 tous, 2 surtout les moins connus. */
export function draw(tier: number, rng: Rng, pool = COUNTRIES): Country {
  const known = pool.filter((c) => FAMOUS.includes(c));
  const rare = pool.filter((c) => !FAMOUS.includes(c));
  const from = tier === 0 ? known : tier === 1 ? (rng() < 0.6 ? known : rare) : rng() < 0.3 ? known : rare;
  const l = from.length ? from : pool;
  return l[Math.floor(rng() * l.length)];
}
/** Dix questions variées, identiques pour une même graine. */
export function mixed(rng: Rng, n = 10): Ask[] {
  const plan: Kind[] = ['flagOf', 'spot', 'cap', 'shapeOf', 'near', 'flag', 'cityOf', 'capOf', 'shape', 'spot'];
  const used = new Set<string>();
  return Array.from({ length: n }, (_, i) => {
    const kind = plan[i % plan.length];
    let c = draw(i < 4 ? 0 : i < 7 ? 1 : 2, rng);
    for (let k = 0; k < 80 && (used.has(c.id) || !kindsFor(c.id).includes(kind)); k++) c = draw(i < 4 ? 0 : 1, rng);
    used.add(c.id);
    return ask(kind, c.id, rng, 4, i > 6);
  });
}
