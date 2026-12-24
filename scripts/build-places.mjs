/**
 * Fabrique les villes à placer et les liaisons maritimes entre pays.
 *   node scripts/build-places.mjs
 * Source : Natural Earth, lieux habités au 1:10 000 000 (domaine public).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const URL_ = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_populated_places.geojson';
const rows = JSON.parse(readFileSync('src/data/countries.json', 'utf8'));
const raw = JSON.parse(readFileSync('src/data/world.json', 'utf8'));
const { features } = await (await fetch(URL_)).json();

const RAD = Math.PI / 180;
const km = ([a, b], [c, d]) => {
  const h = Math.sin(((c - a) * RAD) / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin(((d - b) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const CODE = { KOS: 'XKX', PSX: 'PSE', SDS: 'SSD' };
/** Villes au rattachement disputé : jamais demandées. */
const SKIP = new Set(['Simferopol', 'Sevastopol', 'Yalta', 'Kerch', 'Feodosiya', 'Srinagar', 'Jammu', 'Gilgit', 'Muzaffarabad', 'Leh', 'Stepanakert', 'Xankändi', 'Agdam', 'Laayoune', 'Dakhla', 'Olenivka', 'Donetsk', 'Luhansk', 'Tiraspol', 'Sukhumi', 'Tskhinvali', 'Mariupol']);
/** Noms corrigés à la main : [français, anglais], ou null pour écarter la ville. */
const FIX = {
  'MAR:Oujda': ['Oujda', 'Oujda'], 'HTI:chansolme': ['Port-de-Paix', 'Port-de-Paix'], 'NER:Maradi': ['Maradi', 'Maradi'], 'PAN:Colón': ['Colón', 'Colón'], 'SAU:Haïl': ['Haïl', 'Ha’il'], 'URY:Tacuarembó': ['Tacuarembó', 'Tacuarembó'],
  'MYS:Malacca': ['Malacca', 'Malacca'], 'LKA:Trinquemalay': ['Trincomalee', 'Trincomalee'], 'BLZ:El Cayo': ['San Ignacio', 'San Ignacio'], 'SDN:Dongola': ['Dongola', 'Dongola'], 'MEX:Tampico': ['Tampico', 'Tampico'], 'USA:New York': ['New York', 'New York'], 'MEX:Puebla': ['Puebla', 'Puebla'], 'TJK:Kuybyshev': null, 'DZA:Arak': null, 'FRA:Cayenne': null, 'FRA:Saint-Denis': null, 'FRA:Fort-de-France': null, 'FRA:Mamoudzou': null, 'FRA:Pointe-à-Pitre': null, 'FRA:Papeete': null, 'ESP:Las Palmas de Gran Canaria': null, 'ESP:Santa Cruz de Tenerife': null, 'PRT:Ponta Delgada': null, 'PRT:Funchal': null, 'ECU:Santa Cruz': null, 'AZE:Kapan': null, 'SEN:Kaédi': null, 'ARM:Kapan': ['Kapan', 'Kapan'], 'NOR:Longyearbyen': null, 'MRT:Saint-Louis': null, 'SOM:Mandera': null,
};
const clean = (s) => s.replace(/ʻ|'|ʼ/g, '’').replace(/\s*\(.*\)$/, '').trim();
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
/* La Banque mondiale situe mal plusieurs capitales : Natural Earth corrige celles qui s'écartent. */
const FIXED = new Set(['TWN', 'VAT', 'XKX', 'PSE', 'ISR', 'NRU', 'LKA', 'BDI', 'BOL', 'TZA', 'KAZ', 'MMR', 'NGA', 'CIV']);
for (const c of rows) {
  if (FIXED.has(c.id)) continue;
  const p = features.map((f) => f.properties).filter((q) => (CODE[q.ADM0_A3] ?? q.ADM0_A3) === c.id && /^Admin-0/.test(q.FEATURECLA)).sort((a, b) => (fold(b.NAME_EN ?? '') === fold(c.capEn)) - (fold(a.NAME_EN ?? '') === fold(c.capEn)) || a.FEATURECLA.length - b.FEATURECLA.length)[0];
  if (!p) { console.log('pas de capitale', c.id); continue; }
  const at = [Math.round(p.LATITUDE * 100) / 100, Math.round(p.LONGITUDE * 100) / 100];
  if (km(at, c.cap) > 8) console.log(c.id, c.capFr, '/', p.NAME_EN, Math.round(km(at, c.cap)), 'km');
  c.cap = at;
}
writeFileSync('src/data/countries.json', `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
const cities = {};
for (const c of rows) {
  const span = Math.sqrt(c.area);
  const mine = features.map((f) => f.properties).filter((p) => (CODE[p.ADM0_A3] ?? p.ADM0_A3) === c.id && !SKIP.has(p.NAME) && !SKIP.has(p.NAME_EN)).sort((a, b) => a.SCALERANK - b.SCALERANK || b.POP_MAX - a.POP_MAX);
  const kept = [];
  for (const p of mine) {
    const at = [p.LATITUDE, p.LONGITUDE];
    if (km(at, c.cap) < Math.max(14, span * 0.05) || kept.some((k) => km(at, [k[2], k[3]]) < Math.max(12, span * 0.1))) continue;
    const fr = clean(p.NAME_FR ?? p.NAME);
    const fix = FIX[`${c.id}:${fr}`];
    if (fix === null || [c.capFr, c.capEn].some((n) => fold(n) === fold(p.NAME_EN ?? p.NAME) || fold(n) === fold(p.NAME))) continue;
    kept.push([fix?.[0] ?? fr, fix?.[1] ?? clean(p.NAME_EN ?? p.NAME), Math.round(at[0] * 100) / 100, Math.round(at[1] * 100) / 100]);
    if (kept.length === 6) break;
  }
  cities[c.id] = kept;
}

/* Liaisons maritimes : chaque pays a au moins deux portes de sortie, et le monde entier se tient. */
const arcs = raw.arcs.map((a) => {
  let x = 0;
  let y = 0;
  return a.map(([dx, dy]) => [(x += dx) * raw.s[0] + raw.o[0], (y += dy) * raw.s[1] + raw.o[1]]);
});
const edge = Object.fromEntries(rows.map((c) => {
  const s = raw.shapes.find((q) => q.id === c.id);
  const pts = (s?.a ?? []).flat(2).flatMap((i) => arcs[i < 0 ? ~i : i]).map(([x, y]) => [y, x]);
  const step = Math.max(1, Math.floor(pts.length / 160));
  return [c.id, pts.length ? pts.filter((_, i) => i % step === 0) : [c.cap]];
}));
const pairs = [];
rows.forEach((a, i) => rows.slice(i + 1).forEach((b) => {
  if (a.near.includes(b.id)) return;
  let best = Infinity;
  if (km(a.cap, b.cap) < 9000) for (const p of edge[a.id]) for (const q of edge[b.id]) best = Math.min(best, km(p, q));
  if (best < Infinity) pairs.push([best, a.id, b.id]);
}));
pairs.sort((a, b) => a[0] - b[0]);
const sea = Object.fromEntries(rows.map((c) => [c.id, []]));
const near = Object.fromEntries(rows.map((c) => [c.id, c.near]));
const join = (a, b) => sea[a].includes(b) || (sea[a].push(b), sea[b].push(a));
for (const [d, a, b] of pairs) if (d < 3200 && (near[a].length + sea[a].length < 2 || near[b].length + sea[b].length < 2)) join(a, b);
const root = Object.fromEntries(rows.map((c) => [c.id, c.id]));
const find = (x) => (root[x] === x ? x : (root[x] = find(root[x])));
rows.forEach((c) => [...c.near, ...sea[c.id]].forEach((n) => (root[find(c.id)] = find(n))));
for (const [, a, b] of pairs) if (find(a) !== find(b)) (join(a, b), (root[find(a)] = find(b)));
// Traversées que tout atlas montre.
for (const [a, b] of [['BRA', 'SEN'], ['USA', 'RUS'], ['CAN', 'GBR'], ['ESP', 'MAR'], ['ITA', 'TUN'], ['JPN', 'KOR'], ['JPN', 'RUS'], ['AUS', 'IDN'], ['AUS', 'NZL'], ['NZL', 'CHL'], ['IND', 'LKA'], ['MDG', 'MOZ'], ['YEM', 'DJI'], ['GRC', 'CYP'], ['ISL', 'NOR'], ['PRT', 'CPV'], ['JPN', 'USA'], ['FRA', 'GBR'], ['PHL', 'TWN'], ['USA', 'CUB']]) if (!near[a].includes(b)) join(a, b);
writeFileSync('src/data/places.json', JSON.stringify({ cities, sea }).replace(/("[A-Z]{3}":)/g, '\n$1') + '\n');
const seen = new Set(['FRA']);
const q = ['FRA'];
while (q.length) for (const n of [...near[q[0]], ...sea[q.shift()]]) if (!seen.has(n)) (seen.add(n), q.push(n));
console.log(Object.values(cities).flat().length, 'villes,', seen.size, 'pays reliés sur', rows.length, ', sans ville :', rows.filter((c) => !cities[c.id].length).map((c) => c.id).join(' '));
