/**
 * Fabrique les données du jeu : carte simplifiée, fiches des pays et drapeaux.
 *   node scripts/build-data.mjs
 * Sources : Natural Earth (world-atlas), world-countries (ODbL), Banque mondiale (CC BY 4.0), flag-icons (MIT).
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as topo from 'topojson-client';
import * as simp from 'topojson-simplify';

const require = createRequire(import.meta.url);
const read = (m) => JSON.parse(readFileSync(require.resolve(m), 'utf8'));
const all = read('world-countries/countries.json');
const atlas = read('world-atlas/countries-50m.json');
const EXTRA = ['VAT', 'PSE', 'TWN', 'UNK'];
const list = all.filter((c) => c.unMember || EXTRA.includes(c.cca3)).map((c) => ({ ...c, cca3: c.cca3 === 'UNK' ? 'XKX' : c.cca3 }));

const FR = { COD: 'République démocratique du Congo', COG: 'République du Congo', CPV: 'Cap-Vert', MUS: 'Maurice', PLW: 'Palaos', SWZ: 'Eswatini', VAT: 'Vatican', NGA: 'Nigeria', SUR: 'Suriname', SAU: 'Arabie saoudite', STP: 'Sao Tomé-et-Principe', LBR: 'Liberia' };
const EN = { COD: 'Democratic Republic of the Congo', TUR: 'Turkey', VAT: 'Vatican', TLS: 'East Timor' };
const CAP_FR = { ALB: 'Tirana', AND: 'Andorre-la-Vieille', ARE: 'Abou Dabi', ARM: 'Erevan', ATG: 'Saint John’s', AUT: 'Vienne', AZE: 'Bakou', BEL: 'Bruxelles', BGD: 'Dacca', BRA: 'Brasilia', BTN: 'Thimphou', CHE: 'Berne', CHN: 'Pékin', COL: 'Bogota', CUB: 'La Havane', CYP: 'Nicosie', DNK: 'Copenhague', DOM: 'Saint-Domingue', DZA: 'Alger', EGY: 'Le Caire', ETH: 'Addis-Abeba', GBR: 'Londres', GEO: 'Tbilissi', GRC: 'Athènes', GRD: 'Saint-Georges', GTM: 'Guatemala', IDN: 'Jakarta', IRN: 'Téhéran', IRQ: 'Bagdad', ISR: 'Jérusalem', KAZ: 'Astana', KGZ: 'Bichkek', KHM: 'Phnom Penh', KIR: 'Tarawa-Sud', KOR: 'Séoul', KWT: 'Koweït', LBN: 'Beyrouth', LTU: 'Vilnius', MEX: 'Mexico', MDA: 'Chisinau', MLT: 'La Valette', MNG: 'Oulan-Bator', MMR: 'Naypyidaw', MUS: 'Port-Louis', NPL: 'Katmandou', OMN: 'Mascate', PAN: 'Panama', PHL: 'Manille', POL: 'Varsovie', PRT: 'Lisbonne', PRY: 'Asuncion', ROU: 'Bucarest', RUS: 'Moscou', SAU: 'Riyad', SGP: 'Singapour', SMR: 'Saint-Marin', SOM: 'Mogadiscio', SSD: 'Djouba', SDN: 'Khartoum', STP: 'Sao Tomé', SWZ: 'Mbabane', SYR: 'Damas', TCD: 'N’Djaména', TJK: 'Douchanbé', TKM: 'Achgabat', TLS: 'Dili', TON: 'Nukuʻalofa', TUN: 'Tunis', UKR: 'Kyiv', USA: 'Washington', UZB: 'Tachkent', VAT: 'Cité du Vatican', VNM: 'Hanoï', VUT: 'Port-Vila', YEM: 'Sanaa', ZAF: 'Pretoria', KNA: 'Basseterre', LKA: 'Sri Jayawardenapura Kotte', TWN: 'Taipei', MDV: 'Malé' };
const CAP_EN = { LKA: 'Sri Jayawardenepura Kotte', SWZ: 'Mbabane', SMR: 'San Marino', USA: 'Washington, D.C.', TON: 'Nukuʻalofa', ATG: 'St. John’s', GRD: 'St. George’s', TCD: 'N’Djamena', YEM: 'Sanaa', ZAF: 'Pretoria', ISL: 'Reykjavík' };
/** Capitales absentes de la base de la Banque mondiale, ou différentes. */
const AT = { TWN: [25.04, 121.56], VAT: [41.9, 12.45], XKX: [42.66, 21.17], PSE: [31.9, 35.2], ISR: [31.78, 35.22], NRU: [-0.55, 166.92], TUV: [-8.52, 179.2], LIE: [47.14, 9.52], MCO: [43.73, 7.42], SMR: [43.94, 12.45], AND: [42.5, 1.52], LKA: [6.89, 79.9], BDI: [-3.43, 29.92], PLW: [7.5, 134.62], FSM: [6.92, 158.16], SWZ: [-26.32, 31.14], BOL: [-19.04, -65.26], TZA: [-6.17, 35.74], KAZ: [51.13, 71.43], MMR: [19.75, 96.1], NGA: [9.06, 7.49], CIV: [6.82, -5.28] };
const POP = { TWN: 23_400_000, VAT: 500 };
const SUB_FR = { 'Southern Asia': 'Asie du Sud', 'Middle Africa': 'Afrique centrale', 'Southeast Europe': 'Europe du Sud-Est', 'Southern Europe': 'Europe du Sud', 'Western Asia': 'Asie de l’Ouest', 'South America': 'Amérique du Sud', Caribbean: 'Caraïbes', 'Australia and New Zealand': 'Australie et Nouvelle-Zélande', 'Central Europe': 'Europe centrale', 'Eastern Africa': 'Afrique de l’Est', 'Western Europe': 'Europe de l’Ouest', 'Western Africa': 'Afrique de l’Ouest', 'Eastern Europe': 'Europe de l’Est', 'Central America': 'Amérique centrale', 'South-Eastern Asia': 'Asie du Sud-Est', 'Southern Africa': 'Afrique australe', 'North America': 'Amérique du Nord', 'Eastern Asia': 'Asie de l’Est', 'Northern Europe': 'Europe du Nord', 'Northern Africa': 'Afrique du Nord', Melanesia: 'Mélanésie', Micronesia: 'Micronésie', 'Central Asia': 'Asie centrale', Polynesia: 'Polynésie' };

/* ---------- Banque mondiale : population et position des capitales ---------- */
const wb = async (path) => (await (await fetch(`https://api.worldbank.org/v2/${path}`)).json())[1];
/** Traductions et mises à jour que les bases n'ont pas. */
const WORD_FR = { 'Belizean Creole': 'créole bélizien', Comorian: 'comorien', 'Upper Guinea Creole': 'créole de Haute-Guinée', Lao: 'lao', Berber: 'berbère', Khoekhoe: 'khoïkhoï', Kwangali: 'kwangali', Sami: 'same', 'New Zealand Sign Language': 'langue des signes néo-zélandaise', Chibarwe: 'chibarwe', Kalanga: 'kalanga', Khoisan: 'khoïsan', Ndau: 'ndau', Tonga: 'tonga', 'Zimbabwean Sign Language': 'langue des signes du Zimbabwe', 'Kiribati dollar': 'dollar de Kiribati', 'Tuvaluan dollar': 'dollar de Tuvalu' };
const MONEY = { ZWE: [['or du Zimbabwe (ZiG)', 'dollar des États-Unis'], ['Zimbabwe Gold (ZiG)', 'US Dollar']], BGR: [['euro'], ['Euro']] };
const pops = Object.fromEntries((await wb('country/all/indicator/SP.POP.TOTL?format=json&per_page=400&mrnev=1')).map((r) => [r.countryiso3code, r.value]));
const caps = Object.fromEntries((await wb('country?format=json&per_page=400')).filter((r) => r.latitude).map((r) => [r.id, [Number(r.latitude), Number(r.longitude)]]));

/* ---------- Carte : fusions, simplification, coloriage ---------- */
const geoms = atlas.objects.countries.geometries;
const byNum = Object.fromEntries(list.map((c) => [c.ccn3, c.cca3]));
const HOST = { Somaliland: 'SOM', 'N. Cyprus': 'CYP', Kosovo: 'XKX' };
const code = (g) => HOST[g.properties.name] ?? byNum[g.id] ?? null;
const groups = new Map();
for (const g of geoms) {
  if (g.properties.name === 'Antarctica') continue;
  const key = code(g) ?? `~${g.properties.name}`;
  groups.set(key, [...(groups.get(key) ?? []), g]);
}
const merged = [...groups].map(([key, gs]) => ({ ...(gs.length > 1 ? topo.mergeArcs(atlas, gs) : gs[0]), id: key }));
let world = { ...atlas, objects: { countries: { type: 'GeometryCollection', geometries: merged } } };
world = simp.presimplify(world);
world = simp.simplify(world, simp.quantile(world, 0.45));
world = topo.quantize(world, 3e4);
const kept = world.objects.countries.geometries;
const near = topo.neighbors(kept);
const tint = new Array(kept.length).fill(-1);
[...kept.keys()].sort((a, b) => near[b].length - near[a].length).forEach((i) => {
  const used = new Set(near[i].map((j) => tint[j]));
  const free = [0, 1, 2, 3, 4].filter((c) => !used.has(c));
  tint[i] = free[(i * 7) % free.length] ?? 0;
});
const shapes = kept.map((g, i) => ({ id: g.id.startsWith('~') ? '' : g.id, t: tint[i], a: g.type === 'Polygon' ? [g.arcs] : g.arcs }));
writeFileSync('src/data/world.json', JSON.stringify({ s: world.transform.scale, o: world.transform.translate, arcs: world.arcs, shapes }));

/* ---------- Fiches ---------- */
const names = (type, lang) => {
  const d = new Intl.DisplayNames(lang, { type });
  return (k, fallback) => {
    try {
      const n = d.of(k);
      return n && n !== k ? n : fallback;
    } catch {
      return fallback;
    }
  };
};
const [curFr, curEn, lanFr, lanEn] = [names('currency', 'fr'), names('currency', 'en'), names('language', 'fr'), names('language', 'en')];
mkdirSync('public/flags', { recursive: true });
const known = new Set(list.map((c) => c.cca3));
const rows = list.map((c) => {
  const id = c.cca3;
  const cap = AT[id] ?? caps[id] ?? c.latlng;
  if (!AT[id] && !caps[id]) console.warn('capitale non située', id);
  if (!(pops[id] ?? POP[id])) console.warn('population absente', id);
  copyFileSync(require.resolve(`flag-icons/flags/4x3/${c.cca2.toLowerCase()}.svg`), `public/flags/${id.toLowerCase()}.svg`);
  return {
    id,
    fr: (FR[id] ?? c.translations.fra.common).replace(/'/g, '’'),
    en: (EN[id] ?? c.name.common).replace(/'/g, '’'),
    capFr: CAP_FR[id] ?? c.capital[0],
    capEn: CAP_EN[id] ?? c.capital[0],
    at: c.latlng.map((n) => Math.round(n * 10) / 10),
    cap: cap.map((n) => Math.round(n * 100) / 100),
    area: c.area,
    pop: Math.round(pops[id] ?? POP[id]),
    zone: c.region === 'Americas' ? (c.subregion === 'South America' ? 'sam' : 'nam') : { Africa: 'afr', Asia: 'asi', Europe: 'eur', Oceania: 'oce' }[c.region],
    subFr: SUB_FR[c.subregion],
    subEn: c.subregion,
    curFr: MONEY[id]?.[0] ?? Object.entries(c.currencies).map(([k, v]) => curFr(k, WORD_FR[v.name] ?? v.name)),
    curEn: MONEY[id]?.[1] ?? Object.entries(c.currencies).map(([k, v]) => curEn(k, v.name)),
    lanFr: Object.entries(c.languages).map(([k, v]) => lanFr(k, WORD_FR[v] ?? v)),
    lanEn: Object.entries(c.languages).map(([k, v]) => lanEn(k, v)),
    near: (id === 'LKA' ? [] : c.borders).map((b) => (b === 'UNK' ? 'XKX' : b)).filter((b) => known.has(b)),
  };
});
writeFileSync('src/data/countries.json', `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
console.log(rows.length, 'pays,', shapes.length, 'formes, sans contour :', rows.filter((r) => !shapes.some((s) => s.id === r.id)).map((r) => r.id).join(' '));
