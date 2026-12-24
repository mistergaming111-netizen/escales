import { L } from '../lib/i18n';
import shapes from './departments.json';

export interface Dep {
  code: string;
  name: string;
  /** Préfecture. */
  town: string;
  reg: string;
  d: string;
  at: [number, number];
  near: string[];
}
const NAMES = `01 Ain|Bourg-en-Bresse|ara;02 Aisne|Laon|hdf;03 Allier|Moulins|ara;04 Alpes-de-Haute-Provence|Digne-les-Bains|pac;05 Hautes-Alpes|Gap|pac;06 Alpes-Maritimes|Nice|pac;07 Ardèche|Privas|ara;08 Ardennes|Charleville-Mézières|ges;09 Ariège|Foix|occ;10 Aube|Troyes|ges;11 Aude|Carcassonne|occ;12 Aveyron|Rodez|occ;13 Bouches-du-Rhône|Marseille|pac;14 Calvados|Caen|nor;15 Cantal|Aurillac|ara;16 Charente|Angoulême|naq;17 Charente-Maritime|La Rochelle|naq;18 Cher|Bourges|cvl;19 Corrèze|Tulle|naq;21 Côte-d’Or|Dijon|bfc;22 Côtes-d’Armor|Saint-Brieuc|bre;23 Creuse|Guéret|naq;24 Dordogne|Périgueux|naq;25 Doubs|Besançon|bfc;26 Drôme|Valence|ara;27 Eure|Évreux|nor;28 Eure-et-Loir|Chartres|cvl;29 Finistère|Quimper|bre;2A Corse-du-Sud|Ajaccio|cor;2B Haute-Corse|Bastia|cor;30 Gard|Nîmes|occ;31 Haute-Garonne|Toulouse|occ;32 Gers|Auch|occ;33 Gironde|Bordeaux|naq;34 Hérault|Montpellier|occ;35 Ille-et-Vilaine|Rennes|bre;36 Indre|Châteauroux|cvl;37 Indre-et-Loire|Tours|cvl;38 Isère|Grenoble|ara;39 Jura|Lons-le-Saunier|bfc;40 Landes|Mont-de-Marsan|naq;41 Loir-et-Cher|Blois|cvl;42 Loire|Saint-Étienne|ara;43 Haute-Loire|Le Puy-en-Velay|ara;44 Loire-Atlantique|Nantes|pdl;45 Loiret|Orléans|cvl;46 Lot|Cahors|occ;47 Lot-et-Garonne|Agen|naq;48 Lozère|Mende|occ;49 Maine-et-Loire|Angers|pdl;50 Manche|Saint-Lô|nor;51 Marne|Châlons-en-Champagne|ges;52 Haute-Marne|Chaumont|ges;53 Mayenne|Laval|pdl;54 Meurthe-et-Moselle|Nancy|ges;55 Meuse|Bar-le-Duc|ges;56 Morbihan|Vannes|bre;57 Moselle|Metz|ges;58 Nièvre|Nevers|bfc;59 Nord|Lille|hdf;60 Oise|Beauvais|hdf;61 Orne|Alençon|nor;62 Pas-de-Calais|Arras|hdf;63 Puy-de-Dôme|Clermont-Ferrand|ara;64 Pyrénées-Atlantiques|Pau|naq;65 Hautes-Pyrénées|Tarbes|occ;66 Pyrénées-Orientales|Perpignan|occ;67 Bas-Rhin|Strasbourg|ges;68 Haut-Rhin|Colmar|ges;69 Rhône|Lyon|ara;70 Haute-Saône|Vesoul|bfc;71 Saône-et-Loire|Mâcon|bfc;72 Sarthe|Le Mans|pdl;73 Savoie|Chambéry|ara;74 Haute-Savoie|Annecy|ara;75 Paris|Paris|idf;76 Seine-Maritime|Rouen|nor;77 Seine-et-Marne|Melun|idf;78 Yvelines|Versailles|idf;79 Deux-Sèvres|Niort|naq;80 Somme|Amiens|hdf;81 Tarn|Albi|occ;82 Tarn-et-Garonne|Montauban|occ;83 Var|Toulon|pac;84 Vaucluse|Avignon|pac;85 Vendée|La Roche-sur-Yon|pdl;86 Vienne|Poitiers|naq;87 Haute-Vienne|Limoges|naq;88 Vosges|Épinal|ges;89 Yonne|Auxerre|bfc;90 Territoire de Belfort|Belfort|bfc;91 Essonne|Évry-Courcouronnes|idf;92 Hauts-de-Seine|Nanterre|idf;93 Seine-Saint-Denis|Bobigny|idf;94 Val-de-Marne|Créteil|idf;95 Val-d’Oise|Cergy|idf;971 Guadeloupe|Basse-Terre|gua;972 Martinique|Fort-de-France|mar;973 Guyane|Cayenne|guy;974 La Réunion|Saint-Denis|reu;976 Mayotte|Mamoudzou|may`;
const S = Object.fromEntries((shapes as { c: string; d: string; at: number[]; n: string[] }[]).map((s) => [s.c, s]));
export const DEPS: Dep[] = NAMES.split(';').map((row) => {
  const [head, town, reg] = row.split('|');
  const code = head.slice(0, head.indexOf(' '));
  return { code, name: head.slice(head.indexOf(' ') + 1), town, reg, d: S[code].d, at: S[code].at as [number, number], near: S[code].n };
});
export const DEP: Record<string, Dep> = Object.fromEntries(DEPS.map((d) => [d.code, d]));
/** Ouvert après un certain nombre de départements : l'avion remplace la route. */
export const FAR: Record<string, number> = { '971': 15, '972': 25, '973': 40, '974': 55, '976': 70, '2A': 20, '2B': 20 };
export const REGIONS: { id: string; name: string; treat: string }[] = [
  { id: 'ara', name: 'Auvergne-Rhône-Alpes', treat: L('la truffade', 'truffade') }, { id: 'bfc', name: 'Bourgogne-Franche-Comté', treat: L('le comté', 'Comté cheese') }, { id: 'bre', name: 'Bretagne', treat: L('le kouign-amann', 'kouign-amann') }, { id: 'cvl', name: 'Centre-Val de Loire', treat: L('la tarte Tatin', 'tarte Tatin') }, { id: 'cor', name: 'Corse', treat: L('le fiadone', 'fiadone') }, { id: 'ges', name: 'Grand Est', treat: L('la quiche lorraine', 'quiche Lorraine') },
  { id: 'hdf', name: 'Hauts-de-France', treat: L('le maroilles', 'Maroilles cheese') }, { id: 'idf', name: 'Île-de-France', treat: L('le brie', 'Brie cheese') }, { id: 'nor', name: 'Normandie', treat: L('le camembert', 'Camembert') }, { id: 'naq', name: 'Nouvelle-Aquitaine', treat: L('le cannelé', 'canelé') }, { id: 'occ', name: 'Occitanie', treat: L('le cassoulet', 'cassoulet') }, { id: 'pdl', name: 'Pays de la Loire', treat: L('le petit-beurre', 'petit-beurre biscuit') }, { id: 'pac', name: 'Provence-Alpes-Côte d’Azur', treat: L('la bouillabaisse', 'bouillabaisse') },
  { id: 'gua', name: 'Guadeloupe', treat: L('le bokit', 'bokit') }, { id: 'mar', name: 'Martinique', treat: L('les accras', 'accras') }, { id: 'guy', name: 'Guyane', treat: L('le bouillon d’awara', 'awara broth') }, { id: 'reu', name: 'La Réunion', treat: L('le rougail saucisse', 'rougail saucisse') }, { id: 'may', name: 'Mayotte', treat: L('le mataba', 'mataba') },
];
export const REG = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
