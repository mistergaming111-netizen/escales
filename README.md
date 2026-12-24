# Escales

26 jeux pour apprendre la carte du monde, en français et en anglais (*Stopovers*).

## L'aventure

| Jeu | Principe |
| --- | --- |
| **Conquête** | Le monde est dans le brouillard. Une épreuve réussie dégage un pays voisin, jusqu'aux 197. |
| **Compagnie aérienne** | Des avions à acheter, des lignes à ouvrir entre les pays conquis : ils volent sur la carte et rapportent des miles. |
| **La France en détail** | Les 101 départements à gagner de voisin en voisin : le reconnaître, son numéro, sa préfecture. |
| **Fleuves et sommets** | 91 fleuves, montagnes, déserts, mers et lacs à découvrir et à nommer sur la carte. |
| **Course au fantôme** | Douze bonnes réponses le plus vite possible, face à son propre record. |
| **Expédition** | Une route à choisir étape par étape, trois vies, des objets à ramasser. |
| **Les six sceaux** | Une grande épreuve par continent, avec un bonus permanent à la clé. |
| **Défi entre amis** | Un lien à envoyer : dix questions identiques, scores comparés, sans compte ni serveur. |

Dans la conquête, chaque pays se perfectionne : bronze, argent puis or en réussissant ses examens (drapeau, capitale, contour, voisins), et ses villes s'allument quand on les place au bon endroit. Les pays conquis rapportent des miles, même en dehors des parties.

## Les autres jeux

| Jeu | Principe |
| --- | --- |
| **Contours** | Trouve le pays à partir de sa forme. Chaque erreur donne la distance et la direction. |
| **Chaud ou froid** | Le globe rougit quand tu approches du pays mystère. |
| **Drapeau caché** | Douze cases à découvrir, un drapeau dessous. |
| **Fiche anonyme** | Superficie, population, langues, monnaie : une ligne de plus à chaque erreur. |
| **Passe-frontières** | Relie deux pays de voisin en voisin. |
| **Le doigt sur la carte** | Montre dix pays sur une carte muette. |
| **L'épingle** | Plante une épingle au plus près de cinq capitales. |
| **Drapeaux** / **Capitales** | Dix questions, dans les deux sens. |
| **L'intrus** | Trois pays ont un point commun, pas le quatrième. |
| **Dans l'ordre** | Range cinq pays par population, superficie, latitude ou nombre de voisins. |
| **À table** / **Bonjour le monde** / **La ménagerie** / **Jours de fête** | Dix questions sur les plats, les langues, les animaux et les fêtes, à noter dans un carnet. |
| **Plus ou moins** | Une série qui s'arrête à la première erreur. |
| **Tour du monde** | Nomme les 197 pays avant la fin du temps. |
| **Duel de drapeaux** | Deux joueurs sur le même écran. |

Quinze jeux ont un défi du jour, identique pour tout le monde. Les 30 derniers jours restent jouables dans les archives.

## Et aussi

- Un **album** de 72 timbres à trouver dans des pochettes, et 20 monuments à bâtir morceau par morceau
- Une **série de jours** avec calendrier, cadeaux et jokers
- Une **escale de saison** avec sa récolte et ses cadeaux, quatre fois par an, et une **rose des vents** à lancer gratuitement une fois par jour, chances affichées
- Un bonus de miles quand les victoires s'enchaînent
- Un **passeport** où chaque pays trouvé laisse un visa tamponné
- Le **comptoir** : vols en temps réel, cartes postales, courrier du jour et trois missions quotidiennes
- Un **atlas** des 197 pays, avec fiche, contour et voisins
- Une **boutique** de cartes murales, d'encres et de couvertures, payées en miles gagnés en jouant. Aucun paiement réel
- Trois musiques originales, un bord de mer et des bruits de tampon, entièrement synthétisés par le navigateur

## Vie privée

Pas de compte, pas de serveur, pas de publicité ni de mesure d'audience. La progression reste dans le navigateur (`localStorage`) et peut s'enregistrer dans un fichier. Seules les polices viennent de l'extérieur (Google Fonts).

## Lancer le projet

Il faut Node.js 20 ou plus récent.

```bash
npm install
npm run dev      # http://localhost:5183
npm run build    # vérifie les types et construit le site dans dist/
npm run data     # régénère la carte, les fiches, les drapeaux, les villes, les reliefs et les départements
```

Le workflow `.github/workflows/deploy.yml` publie le site sur GitHub Pages à chaque envoi sur `main`.

## Sources

- Cartes : [Natural Earth](https://www.naturalearthdata.com), domaine public, via `world-atlas`. Villes et position des capitales : même source
- Fleuves, montagnes, déserts, mers et lacs : Natural Earth
- Départements français : [france-geojson](https://github.com/gregoiredavid/france-geojson), d'après l'IGN et l'INSEE, Licence ouverte
- Fiches des pays : [world-countries](https://github.com/mledoze/countries), licence ODbL 1.0. Le fichier `src/data/countries.json` en est dérivé et reste sous cette licence
- Population : [Banque mondiale](https://data.worldbank.org), CC BY 4.0
- Drapeaux : [flag-icons](https://github.com/lipis/flag-icons), licence MIT

La liste compte les 193 États membres de l'ONU, le Vatican, la Palestine, le Kosovo et Taïwan. Les tracés suivent ces sources et ne prennent position sur aucun différend.

Le code est sous licence MIT (voir `LICENSE`).
