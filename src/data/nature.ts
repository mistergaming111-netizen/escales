import { L } from '../lib/i18n';
import raw from './nature.json';

export type Family = 'river' | 'range' | 'desert' | 'sea' | 'lake';
export interface Feature {
  id: string;
  kind: Family;
  name: string;
  /** Longueur en km ou altitude en mètres. */
  size?: number;
  /** Mer d'arrivée d'un fleuve, ou sommet d'une chaîne. */
  key?: string;
  /** Pays traversés ou riverains, et ceux dont on peut discuter. */
  lands?: string[];
  maybe?: string[];
  fact: string;
  shape: [number, number][][];
}
const S = raw as unknown as Record<string, [number, number][][]>;
/** Mer → océan dont elle dépend. */
export const SEA_OF: Record<string, string> = {};
const sea = (fr: string, en: string, of: string) => { const n = L(fr, en); SEA_OF[n] = of; return n; };
const ATL = sea('océan Atlantique', 'Atlantic Ocean', 'a'), MED = sea('mer Méditerranée', 'Mediterranean Sea', 'a'), NOI = sea('mer Noire', 'Black Sea', 'a'), NOR = sea('mer du Nord', 'North Sea', 'a'), MEX = sea('golfe du Mexique', 'Gulf of Mexico', 'a'), GUI = sea('golfe de Guinée', 'Gulf of Guinea', 'a'), GAS = sea('golfe de Gascogne', 'Bay of Biscay', 'a'), MAN = sea('Manche', 'English Channel', 'a'), BAL = sea('mer Baltique', 'Baltic Sea', 'a');
const KAR = sea('mer de Kara', 'Kara Sea', 'n'), LAP = sea('mer de Laptev', 'Laptev Sea', 'n'), CAS = sea('mer Caspienne', 'Caspian Sea', 'c');
const CHE = sea('mer de Chine orientale', 'East China Sea', 'p'), CHS = sea('mer de Chine méridionale', 'South China Sea', 'p'), JAU = sea('golfe de Bohai', 'Bohai Sea', 'p'), OKH = sea('mer d’Okhotsk', 'Sea of Okhotsk', 'p'), BER = sea('mer de Béring', 'Bering Sea', 'p'), CAL = sea('golfe de Californie', 'Gulf of California', 'p');
const BEN = sea('golfe du Bengale', 'Bay of Bengal', 'i'), ARA = sea('mer d’Arabie', 'Arabian Sea', 'i'), MOZ = sea('canal du Mozambique', 'Mozambique Channel', 'i'), PER = sea('golfe Persique', 'Persian Gulf', 'i');
const w = (s: string) => s.split(' ').filter(Boolean);
const river = (id: string, name: string, size: number, key: string, fact: string): Feature => ({ id, kind: 'river', name, size, key, fact, shape: S[id] });
const range = (id: string, name: string, key: string, size: number, fact: string): Feature => ({ id, kind: 'range', name, key, size, fact, shape: S[id] });
const area = (kind: Family, id: string, name: string, lands: string, maybe: string, fact: string): Feature => ({ id, kind, name, lands: w(lands), maybe: w(maybe), fact, shape: S[id] });

export const FEATURES: Feature[] = [
  river('nil', L('Nil', 'Nile'), 6650, MED, L('Il traverse le Sahara sans recevoir un seul affluent sur ses derniers 2 500 kilomètres.', 'It crosses the Sahara without a single tributary over its last 2,500 kilometres.')),
  river('amazone', L('Amazone', 'Amazon'), 6400, ATL, L('Aucun pont ne la traverse sur son cours principal, et son débit dépasse celui de tous les autres fleuves.', 'No bridge crosses its main course, and it carries more water than any other river.')),
  river('yangtse', L('Yangtsé', 'Yangtze'), 6300, CHE, L('Le plus long fleuve d’Asie retient le plus puissant barrage du monde, celui des Trois-Gorges.', 'Asia’s longest river holds the world’s most powerful dam, the Three Gorges.')),
  river('mississippi', 'Mississippi', 3770, MEX, L('Son nom vient de l’ojibwé et signifie « grand fleuve ».', 'Its name comes from Ojibwe and means “great river”.')),
  river('danube', 'Danube', 2850, NOI, L('Il arrose quatre capitales : Vienne, Bratislava, Budapest et Belgrade.', 'It flows through four capitals: Vienna, Bratislava, Budapest and Belgrade.')),
  river('rhin', L('Rhin', 'Rhine'), 1230, NOR, L('Né dans les Alpes suisses, il finit dans le plus grand port d’Europe, Rotterdam.', 'Born in the Swiss Alps, it ends at Europe’s largest port, Rotterdam.')),
  river('volga', 'Volga', 3530, CAS, L('Le plus long fleuve d’Europe ne rejoint aucun océan.', 'Europe’s longest river never reaches an ocean.')),
  river('gange', L('Gange', 'Ganges'), 2510, BEN, L('Fleuve sacré de l’hindouisme, il forme avec le Brahmapoutre le plus grand delta du monde.', 'Sacred to Hindus, it forms the world’s largest delta together with the Brahmaputra.')),
  river('congo', 'Congo', 4700, ATL, L('C’est le fleuve le plus profond connu : plus de 200 mètres par endroits.', 'It’s the deepest known river, over 200 metres in places.')),
  river('niger', 'Niger', 4180, GUI, L('Il dessine une boucle : il part vers le désert avant de redescendre vers la mer.', 'It draws a loop, heading for the desert before turning back to the sea.')),
  river('mekong', L('Mékong', 'Mekong'), 4350, CHS, L('Il traverse ou longe six pays, de la Chine au Viêt Nam.', 'It crosses or borders six countries, from China to Vietnam.')),
  river('indus', 'Indus', 3180, ARA, L('Il a donné son nom à l’Inde, mais coule surtout au Pakistan.', 'It gave India its name, yet it flows mostly through Pakistan.')),
  river('zambeze', L('Zambèze', 'Zambezi'), 2570, MOZ, L('Il tombe de plus de 100 mètres aux chutes Victoria.', 'It drops more than 100 metres at Victoria Falls.')),
  river('jaune', L('Fleuve Jaune', 'Yellow River'), 5460, JAU, L('Il doit sa couleur au lœss, une poussière fine qu’il emporte par millions de tonnes.', 'It owes its colour to loess, a fine dust it carries by the millions of tonnes.')),
  river('laurent', L('Saint-Laurent', 'Saint Lawrence'), 1200, ATL, L('Il relie les Grands Lacs à la mer, en passant par Montréal et Québec.', 'It links the Great Lakes to the sea, by way of Montreal and Quebec City.')),
  river('colorado', 'Colorado', 2330, CAL, L('C’est lui qui a creusé le Grand Canyon.', 'This is the river that carved the Grand Canyon.')),
  river('ob', 'Ob', 3650, KAR, L('Il reste gelé près de la moitié de l’année.', 'It stays frozen for about half the year.')),
  river('ienissei', L('Ienisseï', 'Yenisei'), 3490, KAR, L('Il sépare la plaine de Sibérie occidentale du plateau de Sibérie centrale.', 'It divides the West Siberian plain from the Central Siberian plateau.')),
  river('lena', L('Léna', 'Lena'), 4290, LAP, L('Son delta, grand comme la Suisse ou presque, gèle plus de six mois par an.', 'Its delta, nearly the size of Switzerland, is frozen more than six months a year.')),
  river('amour', L('Amour', 'Amur'), 2820, OKH, L('Il sert de frontière entre la Chine et la Russie. Les Chinois l’appellent Dragon noir.', 'It marks the border between China and Russia. In Chinese it’s the Black Dragon.')),
  river('orenoque', L('Orénoque', 'Orinoco'), 2140, ATL, L('Un canal naturel, le Casiquiare, le relie au bassin de l’Amazone.', 'A natural channel, the Casiquiare, links it to the Amazon basin.')),
  river('parana', L('Paraná', 'Paraná'), 4880, ATL, L('Le barrage d’Itaipu, entre le Brésil et le Paraguay, est l’un des plus productifs du monde.', 'The Itaipu Dam, between Brazil and Paraguay, is among the most productive in the world.')),
  river('yukon', 'Yukon', 3190, BER, L('Il a porté les bateaux des chercheurs d’or du Klondike en 1898.', 'It carried the boats of the Klondike gold seekers in 1898.')),
  river('seine', 'Seine', 775, MAN, L('Sa source, en Bourgogne, appartient à la ville de Paris.', 'Its source, in Burgundy, belongs to the city of Paris.')),
  river('loire', 'Loire', 1006, GAS, L('Plus long fleuve de France, il naît au mont Gerbier-de-Jonc, en Ardèche.', 'France’s longest river rises at Mont Gerbier-de-Jonc, in Ardèche.')),
  river('rhone', L('Rhône', 'Rhône'), 812, MED, L('Il sort d’un glacier suisse, traverse le Léman et finit en Camargue.', 'It leaves a Swiss glacier, crosses Lake Geneva and ends in the Camargue.')),
  river('elbe', 'Elbe', 1094, NOR, L('Née en République tchèque, elle arrose Dresde puis Hambourg.', 'Born in Czechia, it flows through Dresden and Hamburg.')),
  river('vistule', L('Vistule', 'Vistula'), 1047, BAL, L('Elle relie Cracovie et Varsovie, l’ancienne et l’actuelle capitale de la Pologne.', 'It links Kraków and Warsaw, Poland’s former and present capitals.')),
  river('dniepr', L('Dniepr', 'Dnieper'), 2200, NOI, L('Les Vikings l’empruntaient pour aller commercer jusqu’à Constantinople.', 'Vikings sailed it to trade as far as Constantinople.')),
  river('euphrate', L('Euphrate', 'Euphrates'), 2780, PER, L('Avec le Tigre, il borde la Mésopotamie, dont le nom signifie « entre les fleuves ».', 'With the Tigris it borders Mesopotamia, whose name means “between the rivers”.')),

  range('himalaya', 'Himalaya', 'Everest', 8849, L('Son nom vient du sanskrit et signifie « demeure des neiges ».', 'Its name comes from Sanskrit and means “abode of snow”.')),
  range('karakoram', 'Karakoram', 'K2', 8611, L('Quatre de ses sommets dépassent 8 000 mètres, serrés autour d’un même glacier.', 'Four of its peaks top 8,000 metres, crowded around a single glacier.')),
  range('andes', L('Cordillère des Andes', 'Andes'), 'Aconcagua', 6961, L('La plus longue chaîne de montagnes sur terre : environ 7 000 kilomètres.', 'The longest mountain range on land, about 7,000 kilometres.')),
  range('rocheuses', L('Montagnes Rocheuses', 'Rocky Mountains'), L('mont Elbert', 'Mount Elbert'), 4401, L('La ligne de crête partage les eaux entre le Pacifique et l’Atlantique.', 'Its crest divides the waters between the Pacific and the Atlantic.')),
  range('alpes', L('Alpes', 'Alps'), L('mont Blanc', 'Mont Blanc'), 4806, L('Elles s’étendent sur huit pays, de la France à la Slovénie.', 'They stretch across eight countries, from France to Slovenia.')),
  range('pyrenees', L('Pyrénées', 'Pyrenees'), L('pic d’Aneto', 'Aneto'), 3404, L('Un pays entier, Andorre, tient au milieu.', 'One whole country, Andorra, fits right in the middle.')),
  range('caucase', L('Caucase', 'Caucasus'), L('Elbrouz', 'Elbrus'), 5642, L('Entre deux mers, plus de cinquante langues y sont parlées.', 'Lying between two seas, it’s home to more than fifty languages.')),
  range('oural', L('Oural', 'Urals'), L('mont Narodnaïa', 'Mount Narodnaya'), 1895, L('Cette vieille chaîne sépare par convention l’Europe de l’Asie.', 'By convention, this old range separates Europe from Asia.')),
  range('atlas', 'Atlas', L('djebel Toubkal', 'Jebel Toubkal'), 4167, L('Il doit son nom au titan condamné à porter le ciel.', 'It’s named after the titan condemned to hold up the sky.')),
  range('appalaches', L('Appalaches', 'Appalachians'), L('mont Mitchell', 'Mount Mitchell'), 2037, L('Un sentier balisé de plus de 3 500 kilomètres les parcourt.', 'A marked trail of more than 3,500 kilometres runs along them.')),
  range('drakensberg', 'Drakensberg', 'Thabana Ntlenyana', 3482, L('Son nom signifie « montagne du dragon » en afrikaans.', 'Its name means “dragon’s mountain” in Afrikaans.')),
  range('australienne', L('Cordillère australienne', 'Great Dividing Range'), L('mont Kosciuszko', 'Mount Kosciuszko'), 2228, L('Elle longe la côte est de l’Australie sur 3 500 kilomètres.', 'It follows Australia’s east coast for 3,500 kilometres.')),
  range('alpesud', L('Alpes du Sud', 'Southern Alps'), 'Aoraki', 3724, L('Edmund Hillary s’y est entraîné avant de gravir l’Everest.', 'Edmund Hillary trained here before climbing Everest.')),
  range('carpates', L('Carpates', 'Carpathians'), 'Gerlach', 2655, L('Elles abritent la plus grande population d’ours bruns d’Europe hors Russie.', 'They hold Europe’s largest brown bear population outside Russia.')),
  range('tianshan', 'Tian Shan', 'Jengish Chokusu', 7439, L('Les « monts célestes » : la pomme sauvage dont viennent nos pommes y pousse encore.', 'The “heavenly mountains”, where the wild ancestor of our apples still grows.')),
  range('altai', L('Altaï', 'Altai'), L('Béloukha', 'Belukha'), 4506, L('Quatre pays s’y rejoignent : Russie, Kazakhstan, Chine et Mongolie.', 'Four countries meet here: Russia, Kazakhstan, China and Mongolia.')),
  range('scandinaves', L('Alpes scandinaves', 'Scandinavian Mountains'), 'Galdhøpiggen', 2469, L('Leurs vallées, creusées par les glaciers puis noyées par la mer, sont les fjords.', 'Its valleys, carved by glaciers then flooded by the sea, are the fjords.')),
  range('hindou', L('Hindou Kouch', 'Hindu Kush'), 'Tirich Mir', 7708, L('La passe de Khyber, à ses pieds, a vu défiler marchands et armées pendant des millénaires.', 'The nearby Khyber Pass has seen merchants and armies go by for millennia.')),
  range('alaska', L('Chaîne d’Alaska', 'Alaska Range'), 'Denali', 6190, L('Elle porte le plus haut sommet d’Amérique du Nord.', 'It holds the highest peak in North America.')),
  range('nevada', 'Sierra Nevada', L('mont Whitney', 'Mount Whitney'), 4421, L('Les plus gros arbres du monde, les séquoias géants, poussent sur ses pentes.', 'The world’s largest trees, giant sequoias, grow on its slopes.')),

  area('desert', 'sahara', 'Sahara', 'DZA EGY LBY MLI MRT MAR NER TCD TUN SDN', 'ERI ETH BFA SEN DJI SOM NGA', L('Il y a 6 000 ans, c’était une savane avec des lacs et des hippopotames.', 'Six thousand years ago it was a savannah with lakes and hippos.')),
  area('desert', 'gobi', L('Désert de Gobi', 'Gobi Desert'), 'CHN MNG', 'KAZ RUS', L('Les premiers œufs de dinosaure reconnus comme tels y ont été trouvés en 1923.', 'The first eggs recognised as dinosaur eggs were found here in 1923.')),
  area('desert', 'kalahari', L('Kalahari', 'Kalahari'), 'BWA NAM ZAF', 'ZWE ZMB AGO', L('À son bord, le fleuve Okavango se perd dans les sables au lieu d’atteindre la mer.', 'At its edge, the Okavango River vanishes into the sand instead of reaching the sea.')),
  area('desert', 'namib', 'Namib', 'NAM', 'AGO ZAF BWA', L('Des scarabées y boivent le brouillard qui se dépose sur leur dos.', 'Beetles here drink the fog that settles on their backs.')),
  area('desert', 'atacama', L('Désert d’Atacama', 'Atacama Desert'), 'CHL', 'PER BOL ARG', L('L’un des endroits les plus secs du monde, et l’un des meilleurs pour observer les étoiles.', 'One of the driest places on Earth, and one of the best for watching the stars.')),
  area('desert', 'rubalkhali', 'Rub al-Khali', 'SAU OMN ARE YEM', 'QAT', L('Le « quart vide » est la plus grande mer de sable d’un seul tenant.', 'The “Empty Quarter” is the largest continuous sea of sand.')),
  area('desert', 'thar', L('Désert du Thar', 'Thar Desert'), 'IND PAK', '', L('C’est l’un des déserts les plus peuplés du monde.', 'It’s one of the most densely populated deserts in the world.')),
  area('desert', 'taklamakan', 'Taklamakan', 'CHN', 'KGZ KAZ TJK', L('Les caravanes de la route de la soie le contournaient par le nord ou par le sud.', 'Silk Road caravans went around it, by the north or by the south.')),
  area('desert', 'karakoum', L('Karakoum', 'Karakum'), 'TKM', 'KAZ UZB AFG IRN', L('Un cratère de gaz y brûle depuis des décennies, près de Darvaza.', 'A gas crater near Darvaza has been burning here for decades.')),
  area('desert', 'victoriadesert', L('Grand désert de Victoria', 'Great Victoria Desert'), 'AUS', '', L('Le plus grand désert d’Australie porte le nom de la reine Victoria.', 'Australia’s largest desert is named after Queen Victoria.')),
  area('desert', 'sonora', L('Désert de Sonora', 'Sonoran Desert'), 'USA MEX', '', L('C’est le seul endroit où pousse le saguaro, le grand cactus à bras.', 'It’s the only place where the saguaro, the tall cactus with arms, grows.')),
  area('desert', 'lut', 'Dasht-e Lut', 'IRN', 'AFG PAK', L('Des satellites y ont mesuré plus de 70 °C au sol.', 'Satellites have measured ground temperatures above 70 °C here.')),

  area('sea', 'mediterranee', MED, 'FRA ESP ITA GRC TUR EGY LBY TUN DZA MAR HRV ALB MCO SVN MNE BIH SYR LBN ISR CYP MLT', 'GBR PSE PRT', L('Elle s’est presque entièrement asséchée il y a près de six millions d’années.', 'It dried up almost completely nearly six million years ago.')),
  area('sea', 'noire', NOI, 'BGR GEO ROU RUS TUR UKR', 'MDA GRC', L('En profondeur, son eau ne contient plus d’oxygène : les épaves s’y conservent très bien.', 'Its deep waters hold no oxygen, so shipwrecks are remarkably well preserved.')),
  area('sea', 'rouge', L('Mer Rouge', 'Red Sea'), 'DJI EGY ERI SAU SDN YEM', 'ISR JOR SOM ETH', L('Elle s’élargit d’environ un centimètre par an : un océan est en train de naître.', 'It widens by about a centimetre a year: an ocean is being born.')),
  area('sea', 'caspienne', CAS, 'AZE IRN KAZ RUS TKM', '', L('C’est la plus grande étendue d’eau fermée du monde.', 'It’s the largest enclosed body of water in the world.')),
  area('sea', 'nord', NOR, 'BEL DEU DNK FRA GBR NLD NOR', 'SWE ISL', L('Il y a 9 000 ans, une terre habitée, le Doggerland, se trouvait à sa place.', 'Nine thousand years ago an inhabited land, Doggerland, stood in its place.')),
  area('sea', 'baltique', BAL, 'DEU DNK EST FIN LTU LVA POL RUS SWE', 'NOR BLR', L('Son eau est très peu salée, et ses côtes livrent de l’ambre.', 'Its water is barely salty, and its shores yield amber.')),
  area('sea', 'caraibes', L('Mer des Caraïbes', 'Caribbean Sea'), 'COL VEN PAN CUB JAM HND CRI NIC DOM HTI GTM BLZ MEX', 'USA BHS SLV TTO GUY SUR BRB', L('Elle doit son nom aux Kalinagos, que les Espagnols appelaient Caribes.', 'It’s named after the Kalinago people, whom the Spanish called Caribs.')),
  area('sea', 'mexique', MEX, 'MEX USA CUB', 'BHS GTM BLZ HND', L('Le Gulf Stream, qui adoucit l’hiver européen, prend son élan ici.', 'The Gulf Stream, which softens European winters, gathers speed here.')),
  area('sea', 'hudson', L('Baie d’Hudson', 'Hudson Bay'), 'CAN', 'USA', L('Chaque automne, les ours polaires y attendent que la glace se forme.', 'Every autumn, polar bears wait here for the ice to form.')),
  area('sea', 'bengale', BEN, 'BGD IND LKA MMR', 'THA IDN MYS NPL', L('C’est la plus grande baie du monde.', 'It’s the largest bay in the world.')),
  area('sea', 'corail', L('Mer de Corail', 'Coral Sea'), 'AUS PNG SLB VUT', 'FRA NZL FJI IDN', L('Elle borde la Grande Barrière, le plus grand récif corallien du monde.', 'It borders the Great Barrier Reef, the largest coral reef in the world.')),
  area('sea', 'arabie', ARA, 'IND OMN PAK YEM', 'IRN SOM MDV DJI ARE LKA', L('Les boutres profitaient de la mousson : elle les poussait dans un sens l’été, dans l’autre l’hiver.', 'Dhows rode the monsoon, which blows one way in summer and the other in winter.')),
  area('sea', 'chinesud', CHS, 'CHN VNM PHL MYS BRN IDN TWN', 'KHM THA SGP', L('Une grande part du commerce maritime mondial y passe.', 'A large share of the world’s shipping passes through it.')),
  area('sea', 'guinee', GUI, 'NGA GHA CIV CMR BEN TGO GNQ GAB STP', 'LBR COG COD AGO SLE GIN', L('Le point 0°, 0° se trouve là, en pleine mer.', 'The point 0°, 0° lies right here, in open water.')),
  area('sea', 'adriatique', L('Mer Adriatique', 'Adriatic Sea'), 'ITA HRV ALB MNE SVN BIH', 'GRC SRB', L('Plus de mille îles bordent sa rive croate.', 'More than a thousand islands line its Croatian shore.')),
  area('sea', 'manche', MAN, 'FRA GBR', 'BEL IRL NLD', L('Un tunnel de 50 kilomètres passe dessous depuis 1994.', 'A 50-kilometre tunnel has run beneath it since 1994.')),
  area('sea', 'behring', BER, 'RUS USA', 'CAN JPN', L('Deux îles y sont séparées de 4 kilomètres et d’une journée : la ligne de changement de date passe entre elles.', 'Two islands here lie 4 kilometres and one day apart: the date line runs between them.')),
  area('sea', 'tasman', L('Mer de Tasman', 'Tasman Sea'), 'AUS NZL', 'FRA', L('Les Australiens et les Néo-Zélandais l’appellent « the Ditch », le fossé.', 'Australians and New Zealanders call it “the Ditch”.')),

  area('lake', 'victoria', L('Lac Victoria', 'Lake Victoria'), 'KEN TZA UGA', 'RWA BDI', L('Le plus grand lac d’Afrique est aussi l’une des sources du Nil.', 'Africa’s largest lake is also one of the sources of the Nile.')),
  area('lake', 'baikal', L('Lac Baïkal', 'Lake Baikal'), 'RUS', 'MNG', L('Le lac le plus profond du monde contient environ un cinquième de l’eau douce liquide de surface.', 'The world’s deepest lake holds about a fifth of all unfrozen surface fresh water.')),
  area('lake', 'superieur', L('Lac Supérieur', 'Lake Superior'), 'CAN USA', '', L('C’est le plus étendu des lacs d’eau douce.', 'It has the largest surface of any freshwater lake.')),
  area('lake', 'tanganyika', L('Lac Tanganyika', 'Lake Tanganyika'), 'BDI COD TZA ZMB', 'RWA', L('Long de plus de 650 kilomètres, c’est le lac d’eau douce le plus long du monde.', 'Over 650 kilometres long, it’s the longest freshwater lake in the world.')),
  area('lake', 'titicaca', L('Lac Titicaca', 'Lake Titicaca'), 'BOL PER', 'CHL', L('Les Uros y vivent sur des îles flottantes faites de roseaux.', 'The Uros live here on floating islands made of reeds.')),
  area('lake', 'tchad', L('Lac Tchad', 'Lake Chad'), 'CMR TCD NER NGA', 'CAF', L('Il a perdu l’essentiel de sa surface depuis les années 1960.', 'It has lost most of its surface since the 1960s.')),
  area('lake', 'leman', L('Lac Léman', 'Lake Geneva'), 'CHE FRA', '', L('Son jet d’eau, à Genève, monte à 140 mètres.', 'Its fountain in Geneva shoots 140 metres high.')),
  area('lake', 'ladoga', L('Lac Ladoga', 'Lake Ladoga'), 'RUS', 'FIN EST', L('Le plus grand lac d’Europe a sa propre espèce de phoque.', 'Europe’s largest lake has its own kind of seal.')),
  area('lake', 'malawi', L('Lac Malawi', 'Lake Malawi'), 'MWI MOZ TZA', 'ZMB', L('Aucun autre lac n’abrite autant d’espèces de poissons.', 'No other lake is home to as many species of fish.')),
  area('lake', 'sale', L('Grand Lac Salé', 'Great Salt Lake'), 'USA', '', L('Trop salé pour les poissons, il nourrit des millions d’oiseaux grâce à ses petites crevettes.', 'Too salty for fish, it feeds millions of birds with its tiny shrimp.')),
  area('lake', 'morte', L('Mer Morte', 'Dead Sea'), 'JOR ISR PSE', 'SYR LBN EGY', L('Ses rives, à plus de 430 mètres sous le niveau de la mer, sont le point le plus bas des terres.', 'Its shores, more than 430 metres below sea level, are the lowest place on land.')),
].map((f) => ({ ...f, name: f.name[0].toUpperCase() + f.name.slice(1) }));
export const FAMILIES: { id: Family; name: string; color: string }[] = [
  { id: 'river', name: L('Fleuves', 'Rivers'), color: '#8fdcff' }, { id: 'range', name: L('Montagnes', 'Mountains'), color: '#e07a4f' }, { id: 'desert', name: L('Déserts', 'Deserts'), color: '#ffc93c' }, { id: 'sea', name: L('Mers', 'Seas'), color: '#6f9bff' }, { id: 'lake', name: L('Lacs', 'Lakes'), color: '#5fe0c5' },
];
export const FEATURE: Record<string, Feature> = Object.fromEntries(FEATURES.map((f) => [f.id, f]));
