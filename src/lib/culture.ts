import { THINGS, type Thing, type Topic } from '../data/culture';
import { L } from './i18n';
import { shuffle } from './random';
import { read, unlock, write } from './storage';
import { BY_ID, COUNTRIES, FAMOUS } from './world';

export const TOPICS: Topic[] = ['taste', 'hello', 'beast', 'feast'];
export const things = (t: Topic) => THINGS.filter((x) => x.topic === t);
export const notes = (): string[] => read('notes', []);
export function note(ids: string[]) {
  const all = [...new Set([...notes(), ...ids])];
  write('notes', all);
  if (THINGS.every((x) => all.includes(x.id))) unlock('notes');
}
const WHERE: Record<Topic, string> = { taste: L('De quel pays vient ce plat ?', 'Which country is this dish from?'), hello: L('Dans quel pays te salue-t-on ainsi ?', 'In which country would you hear this greeting?'), beast: L('Quel pays est célèbre pour cet animal ?', 'Which country is famous for this animal?'), feast: L('Dans quel pays vit-on cette fête ?', 'Which country holds this festival?') };
const WHICH: Record<Topic, string> = { taste: L('Quel plat vient de ce pays ?', 'Which dish comes from this country?'), hello: L('Comment dit-on bonjour dans ce pays ?', 'How do people say hello in this country?'), beast: L('Quel animal vit dans ce pays ?', 'Which animal lives in this country?'), feast: L('Quelle fête a lieu dans ce pays ?', 'Which festival takes place in this country?') };
export interface CultQ { ask: string; big?: string; flag?: string; options: { id: string; label: string; flag?: boolean }[]; answer: string; why: string; of: string; thing: string }
const fits = (t: Thing, id: string) => t.of === id || t.also.includes(id);
/** Dix questions, dans les deux sens. Un pays où la réponse se défend n'est jamais compté faux. */
export function cultureQ(topic: Topic, rng: () => number, n = 10): CultQ[] {
  const all = things(topic);
  const used = new Set<string>();
  return shuffle(all, rng).filter((t) => !used.has(t.of) && used.add(t.of)).slice(0, n).map((t, i) => {
    const c = BY_ID[t.of];
    if (i % 5 > 2) {
      const foes = shuffle(all.filter((x) => x !== t && !fits(x, t.of)), rng);
      const near = foes.filter((x) => BY_ID[x.of].zone === c.zone);
      const list = [...near.slice(0, 1), ...foes.filter((x) => !near.slice(0, 1).includes(x))].slice(0, 3);
      return { ask: WHICH[topic], big: c.name, flag: c.id, options: shuffle([t, ...list], rng).map((x) => ({ id: x.id, label: x.name })), answer: t.id, why: t.why, of: t.of, thing: t.id };
    }
    const ok = (x: { id: string }) => !fits(t, x.id);
    const near = shuffle(COUNTRIES.filter((x) => ok(x) && x.zone === c.zone && (FAMOUS.includes(x) || c.zone === 'oce')), rng).slice(0, 2);
    const far = shuffle(FAMOUS.filter((x) => ok(x) && !near.includes(x)), rng).slice(0, 3 - near.length);
    return { ask: WHERE[topic], big: t.name, options: shuffle([c, ...near, ...far], rng).map((x) => ({ id: x.id, label: x.name, flag: true })), answer: c.id, why: t.why, of: t.of, thing: t.id };
  });
}
