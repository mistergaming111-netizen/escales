/**
 * Fabrique les tracés des fleuves, montagnes, déserts, mers et lacs, puis la carte des départements.
 *   node scripts/build-nature.mjs
 * Sources : Natural Earth 1:50 000 000 (domaine public), france-geojson d'après IGN et INSEE (Licence ouverte).
 */
import { writeFileSync } from 'node:fs';

const NE = 'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/';
const FR = 'https://cdn.jsdelivr.net/gh/gregoiredavid/france-geojson@master/';
const load = async (u) => (await (await fetch(u)).json()).features;
const [rivers, rivers10, regions, seas, lakes] = await Promise.all([load(`${NE}ne_50m_rivers_lake_centerlines.geojson`), load(`${NE}ne_10m_rivers_lake_centerlines.geojson`), load(`${NE}ne_50m_geography_regions_polys.geojson`), load(`${NE}ne_50m_geography_marine_polys.geojson`), load(`${NE}ne_50m_lakes.geojson`)]);

/** Douglas-Peucker, tolérance en degrés. */
function thin(p, t) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  let best = 0;
  let k = 0;
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy);
  for (let i = 1; i < p.length - 1; i++) {
    const d = len ? Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / len : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
    if (d > best) [best, k] = [d, i];
  }
  return best > t ? [...thin(p.slice(0, k + 1), t).slice(0, -1), ...thin(p.slice(k), t)] : [a, b];
}
const ring = (r, t) => { const m = Math.floor(r.length / 2); return [...thin(r.slice(0, m + 1), t).slice(0, -1), ...thin(r.slice(m), t)]; };
const q = (p) => p.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
const lines = (g) => (g.type === 'LineString' ? [g.coordinates] : g.coordinates);
const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p[0]);
const mid = (l) => { const p = l.flat(); return [(Math.min(...p.map((v) => v[0])) + Math.max(...p.map((v) => v[0]))) / 2, (Math.min(...p.map((v) => v[1])) + Math.max(...p.map((v) => v[1]))) / 2]; };
const inside = (c, b) => !b || (c[0] >= b[0] && c[1] >= b[1] && c[0] <= b[2] && c[1] <= b[3]);

const RIVERS = {
  nil: ['Nile', 'White Nile', 'Victoria Nile', 'Albert Nile', 'Mountain Nile', 'Damietta Branch', 'Rosetta Branch', 'El Bahr el Abyad'], amazone: ['Amazonas'], yangtse: ['Yangtze', 'Tongtian', 'Chang Jiang'], mississippi: ['Mississippi'], danube: ['Danube'], rhin: ['Rhein', 'Rhine', 'Waal'], volga: ['Volga'],
  gange: ['Ganges'], congo: ['Congo', 'Lualaba'], niger: ['Niger'], mekong: ['Mekong'], indus: ['Indus', 'Shiquan'], zambeze: ['Zambezi'], jaune: ['Huang', 'Yellow'], laurent: ['St. Lawrence'], colorado: ['Colorado', [-116, 30, -104, 42]], murray: ['Murray'], ob: ['Ob'], ienissei: ['Yenisey', 'Verkhniy Yenisey'],
  lena: ['Lena'], amour: ['Amur'], orenoque: ['Orinoco'], parana: ['Paraná'], yukon: ['Yukon'], seine: ['Seine', [-1, 47, 6, 50]], loire: ['Loire'], rhone: ['Rhône', 'Rhone', 'Le Rhône', [3, 43, 9, 47]], elbe: ['Elbe', 'Labe'], vistule: ['Vistula', 'Wisla'], dniepr: ['Dnieper', 'Dnepre', 'Dnipro'], euphrate: ['Euphrates', 'Al Furat', 'Firat'],
};
const LANDS = {
  himalaya: ['Himalaya'], karakoram: ['Karakoram'], andes: ['cordillère des Andes'], rocheuses: ['montagnes Rocheuses'], alpes: ['Alpes'], pyrenees: ['Pyrénées'], caucase: ['Caucase'], oural: ['Oural'], atlas: ['Atlas', 'Haut Atlas'], appalaches: ['Appalaches'], drakensberg: ['Drakensberg'], australienne: ['Cordillère australienne'],
  alpesud: ['Alpes du Sud'], carpates: ['Carpates'], tianshan: ['Tian Shan'], altai: ['Altaï'], scandinaves: ['Alpes scandinaves'], hindou: ['Hindou Kouch'], alaska: ["chaîne d'Alaska"], nevada: ['sierra Nevada', [-125, 34, -114, 42]],
  sahara: ['Sahara'], gobi: ['désert de Gobi'], kalahari: ['désert du Kalahari'], namib: ['désert du Namib'], atacama: ["désert d'Atacama"], rubalkhali: ['Rub al-Khali'], thar: ['désert du Thar'], taklamakan: ['désert du Taklamakan'], karakoum: ['désert du Karakoum'], victoriadesert: ['Grand désert de Victoria'], sonora: ['désert de Sonora'], lut: ['Dasht-e Lut'],
};
const WATERS = {
  mediterranee: ['mer Méditerranée'], noire: ['mer Noire'], rouge: ['mer Rouge'], caspienne: ['mer Caspienne'], nord: ['mer du Nord'], baltique: ['mer Baltique'], caraibes: ['mer des Caraïbes'], mexique: ['golfe du Mexique'], hudson: ["baie d'Hudson"], bengale: ['golfe du Bengale'], corail: ['mer de Corail'], arabie: ["mer d'Arabie"],
  chinesud: ['mer de Chine méridionale'], guinee: ['golfe de Guinée'], adriatique: ['mer Adriatique'], manche: ['Manche'], behring: ['mer de Béring'], tasman: ['mer de Tasman'],
};
const LAKES = { victoria: ['Victoria', [30, -4, 36, 2]], baikal: ['Baïkal'], superieur: ['Supérieur'], tanganyika: ['Tanganyika'], titicaca: ['Titicaca'], tchad: ['Tchad'], leman: ['Léman'], ladoga: ['Ladoga'], malawi: ['Malawi'], sale: ['Grand Salé'], morte: ['mer Morte'] };
const out = {};
const take = (list, names, key) => {
  const box = names.find(Array.isArray);
  const ns = names.filter((n) => !Array.isArray(n)).map((n) => n.toLowerCase());
  return list.filter((f) => key.some((k) => ns.includes(String(f.properties[k] ?? '').toLowerCase()))).filter((f) => inside(mid(f.geometry.type.startsWith('Line') || f.geometry.type === 'MultiLineString' ? lines(f.geometry) : polys(f.geometry)), box));
};
for (const [id, n] of Object.entries(RIVERS)) {
  let got = take(rivers, n, ['name', 'name_en']).filter((f) => f.geometry);
  if (!got.length || ['loire', 'rhone', 'seine', 'laurent'].includes(id)) got = take(rivers10.filter((f) => f.geometry), n, ['name', 'name_en', 'name_fr']);
  if (!got.length) { console.log('rien pour', id); continue; }
  out[id] = got.flatMap((f) => lines(f.geometry)).map((l) => q(thin(l, 0.12))).filter((l) => l.length > 1);
}
for (const [src, set, t] of [[regions, LANDS, 0.16], [seas, WATERS, 0.2], [lakes, LAKES, 0.03]]) for (const [id, n] of Object.entries(set)) {
  const got = take(src, n, ['NAME_FR', 'name_fr', 'NAME', 'name']);
  if (!got.length) { console.log('rien pour', id); continue; }
  const all = got.flatMap((f) => polys(f.geometry)).map((r) => ({ r, s: Math.abs(r.reduce((a, [x, y], i) => a + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0) / 2) })).sort((a, b) => b.s - a.s);
  out[id] = all.filter((x) => x.s > all[0].s * 0.03).map((x) => q(ring(x.r, Math.min(t, Math.sqrt(all[0].s) / 30)))).filter((r) => r.length > 3);
}
writeFileSync('src/data/nature.json', `{\n${Object.entries(out).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}\n`);
for (const [k, v] of Object.entries(out)) { const m = mid(v); process.stdout.write(`${k}(${v.length};${m.map(Math.round)}) `); }
console.log('\n', Object.keys(out).length);

/* ---------- Départements ---------- */
const deps = [...await load(`${FR}departements-version-simplifiee.geojson`), ...(await load(`${FR}departements-avec-outre-mer.geojson`)).filter((f) => f.properties.code.length === 3)];
const cos = Math.cos((46.5 * Math.PI) / 180);
const metro = deps.filter((f) => f.properties.code.length === 2);
const S = 100;
const [x0, y1] = [-5.2, 51.15];
const draw = (rs, pt) => rs.map((r) => { const p = []; for (const c of r) { const [x, y] = pt(c).map((v) => Math.round(v)); if (!p.length || p[p.length - 1][0] !== x || p[p.length - 1][1] !== y) p.push([x, y]); } return p; }).filter((p) => p.length > 3).map((p) => `M${p.map((c) => c.join(' ')).join('L')}Z`).join('');
const list = [];
/** Les cinq départements d'outre-mer, chacun dans sa case, à gauche. */
const CELL = { 971: [0, 0], 972: [1, 0], 973: [0, 1], 974: [1, 1], 976: [0, 2] };
for (const f of deps) {
  const code = f.properties.code;
  const rs = polys(f.geometry).map((r) => ({ r, n: r.length })).sort((a, b) => b.n - a.n).map((x) => x.r);
  if (code.length === 2) {
    const pt = ([x, y]) => [(x - x0) * cos * S, (y1 - y) * S];
    const c = mid([rs[0]]);
    list.push({ c: code, d: draw(rs, pt), at: pt(c).map(Math.round) });
  } else {
    const flat = rs.flat();
    const [a, b, c, d] = [Math.min(...flat.map((p) => p[0])), Math.min(...flat.map((p) => p[1])), Math.max(...flat.map((p) => p[0])), Math.max(...flat.map((p) => p[1]))];
    const k = 118 / Math.max((c - a) * Math.cos((((b + d) / 2) * Math.PI) / 180), d - b);
    const [i, j] = CELL[code];
    const [cx, cy] = [-265 + i * 145, 610 + j * 145];
    const w = Math.cos((((b + d) / 2) * Math.PI) / 180);
    list.push({ c: code, d: draw(rs, ([x, y]) => [cx + (x - (a + c) / 2) * w * k, cy - (y - (b + d) / 2) * k]), at: [cx, cy] });
  }
}
/* Voisins : contours qui se touchent sur plusieurs points. */
const pts = new Map(metro.map((f) => [f.properties.code, polys(f.geometry).flat().map(([x, y]) => [x * cos, y])]));
const near = {};
for (const [a, pa] of pts) for (const [b, pb] of pts) if (a < b) {
  let n = 0;
  for (const p of pa) { if (pb.some((k) => Math.abs(k[0] - p[0]) < 0.012 && Math.abs(k[1] - p[1]) < 0.012)) n++; if (n > 2) break; }
  if (n > 2) (near[a] ??= []).push(b), (near[b] ??= []).push(a);
}
list.forEach((d) => (d.n = near[d.c] ?? []));
list.sort((a, b) => (a.c < b.c ? -1 : 1));
writeFileSync('src/data/departments.json', `[\n${list.map((d) => JSON.stringify(d)).join(',\n')}\n]\n`);
console.log(list.length, 'départements', ['75', '01', '29', '2A', '06', '84', '48'].map((c) => `${c}:${near[c]}`).join(' '), 'seuls', list.filter((d) => !d.n.length).map((d) => d.c).join());
console.log(Math.max(...metro.flatMap((f) => polys(f.geometry).flat()).map((p) => (p[0] - x0) * cos * S)), Math.max(...metro.flatMap((f) => polys(f.geometry).flat()).map((p) => (y1 - p[1]) * S)));
