import { FEATURES } from '../data/nature';
import { company, slots, CRAFTS } from './airline';
import { conquered, frontier, income, lands, hold, reserve, sealNeeds, seals, shut } from './conquest';
import { reach, regionDone, regionOf, won } from './france';
import { REGIONS } from '../data/france';
import { L } from './i18n';
import { combo } from './live';
import { found } from './nature';
import { todayKey } from './random';
import { PRIZES, season, seasonReady, seasonState } from './season';
import { packs } from './stamps';
import { days, DAILY, dailyDone, miles, rank, streak, todayTasks } from './storage';
import { ZONES } from './world';

export interface Goal { text: string; ratio: number; to: string }
/** Ce qui est tout près d'aboutir, du plus proche au plus lointain. */
export function goals(): Goal[] {
  const out: Goal[] = [];
  const add = (ratio: number, text: string, to: string) => out.push({ ratio: Math.max(0.02, Math.min(0.99, ratio)), text, to });
  const own = lands();
  const n = Object.keys(own).length;
  if (!n) add(0.99, L('Choisis ton pays de départ', 'Pick your home country'), 'conquete');
  else {
    const step = [10, 25, 50, 75, 100, 150, 197].find((k) => k > n);
    if (step && [...frontier(own)].some((id) => !shut(id))) add((n / step) * 0.96, L(`Encore ${step - n} pays pour atteindre ${step}`, `${step - n} more countries to reach ${step}`), 'conquete');
    for (const z of ZONES) if (!seals()[z.id]) { const [a, b] = [conquered(z.id, own), sealNeeds(z.id)]; if (a >= b) add(0.98, L(`${z.name} : le sceau peut être attaqué`, `${z.name}: the seal can be challenged`), 'sceaux'); else if (a) add((a / b) * 0.94, L(`${z.name} : ${b - a} pays avant le sceau`, `${z.name}: ${b - a} countries before the seal`), 'conquete'); }
    const full = income() * hold();
    if (full > 4 && reserve() > full * 0.8) add(0.97, L('Ta réserve de miles est presque pleine', 'Your mile reserve is almost full'), 'conquete');
    const c = company();
    if (c.fleet.some((p) => !p.line)) add(0.96, L('Un avion attend une ligne', 'A plane is waiting for a route'), 'compagnie');
    else if (n > 1 && c.fleet.length < slots()) { const k = [...CRAFTS].reverse().find((x) => miles() >= x.price * 0.4) ?? CRAFTS[0]; add(Math.min(0.95, miles() / k.price), miles() >= k.price ? L(`Tu peux acheter : ${k.name.toLowerCase()}`, `You can afford a ${k.name.toLowerCase()}`) : L(`Encore ${k.price - miles()} miles : ${k.name.toLowerCase()}`, `${k.price - miles()} more miles: ${k.name.toLowerCase()}`), 'compagnie'); }
  }
  const deps = won();
  if (Object.keys(deps).length) {
    const r = REGIONS.filter((x) => !regionDone(x.id, deps)).map((x) => { const l = regionOf(x.id); const got = l.filter((d) => deps[d.code]).length; return { x, left: l.length - got, k: got / l.length }; }).filter((x) => x.k > 0).sort((a, b) => b.k - a.k)[0];
    if (r && reach(deps).size) add(r.k * 0.97, L(`${r.x.name} : ${r.left} ${r.left > 1 ? 'départements' : 'département'} avant la spécialité`, `${r.x.name}: ${r.left} ${r.left > 1 ? 'departments' : 'department'} before the speciality`), 'france');
  }
  const nat = Object.keys(found()).length;
  if (nat && nat < FEATURES.length) { const s = [10, 25, 50, 75, FEATURES.length].find((k) => k > nat)!; add((nat / s) * 0.93, s - nat === 1 ? L(`Encore un lieu naturel pour atteindre ${s}`, `One more natural feature to reach ${s}`) : L(`Encore ${s - nat} lieux naturels pour atteindre ${s}`, `${s - nat} more natural features to reach ${s}`), 'fleuves-et-sommets'); }
  const bag = packs();
  if (bag.plain + bag.fine + bag.royal) add(0.99, L('Une pochette de timbres à ouvrir', 'A stamp packet to open'), 'album');
  const due = todayTasks().filter((t) => !t.paid && t.got >= t.goal);
  if (due.length) add(0.99, due.length > 1 ? L(`${due.length} missions à encaisser`, `${due.length} missions to claim`) : L(`Mission à encaisser : ${due[0].text.toLowerCase()}`, `Mission to claim: ${due[0].text.toLowerCase()}`), 'comptoir');
  for (const t of todayTasks()) if (!t.paid && t.got < t.goal && t.got) { add(t.got / t.goal, `${t.text} (${t.got}/${t.goal})`, 'comptoir'); }
  const done = DAILY.filter((k) => dailyDone(k)).length;
  if (done && done < DAILY.length) add((done / DAILY.length) * 0.9, DAILY.length - done === 1 ? L('Un défi avant la journée complète', 'One challenge before a full day') : L(`${DAILY.length - done} défis avant la journée complète`, `${DAILY.length - done} challenges before a full day`), 'epingle');
  const r = rank();
  if (r.to) add(((r.score - r.from) / (r.to - r.from)) * 0.95, L(`${r.to - r.score} points avant le rang suivant`, `${r.to - r.score} points to the next rank`), 'passeport');
  const s = season();
  if (s && !seasonReady()) { const x = seasonState(s); const p = PRIZES[x.taken]; if (p) add(x.n / p.at, L(`${p.at - x.n} ${p.at - x.n > 1 ? s.many : s.one} avant : ${p.name.toLowerCase()}`, `${p.at - x.n} ${p.at - x.n > 1 ? s.many : s.one} to go: ${p.name.toLowerCase()}`), ''); }
  if (streak() > 1 && days().last !== todayKey()) add(0.985, L(`Joue une partie pour garder ta série de ${streak()} jours`, `Play one game to keep your ${streak()}-day streak`), 'drapeaux');
  if (combo() >= 3) add(0.93, L(`${combo()} victoires d’affilée, continue`, `${combo()} wins in a row, keep going`), 'fantome');
  // Un seul objectif par destination : la liste reste variée.
  out.sort((a, b) => b.ratio - a.ratio);
  return out.filter((g, i) => out.findIndex((x) => x.to === g.to) === i);
}
