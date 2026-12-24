import { Gamepad2, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Flame } from './components/Days';
import { SeasonDecor } from './components/Extras';
import { LiveToast } from './components/LiveToast';
import { FeatToast, num, SoundPanel } from './components/ui';
import { MODE_BY_ROUTE, MODES } from './data/modes';
import { sfx } from './lib/audio';
import { getLang, L, setLang } from './lib/i18n';
import { useMixer } from './lib/mixer';
import { musicWanted, seaWanted, startMusic, startSea } from './lib/music';
import { reserve, hold, income } from './lib/conquest';
import { portalUrl } from './lib/portal';
import { seasonReady } from './lib/season';
import { spinsLeft } from './lib/wheel';
import { setPlayDate } from './lib/random';
import { packs } from './lib/stamps';
import { dailyDone, days, deskNews, miles, streak, useStore } from './lib/storage';
import { Home } from './modes/Home';
import { page } from './lib/page';

const loadAdventure = () => import('./modes/Adventure');
const FriendMode = page(loadAdventure, 'FriendMode');
const SealMode = page(loadAdventure, 'SealMode');
const TrekMode = page(loadAdventure, 'TrekMode');
const AirlineMode = page(() => import('./modes/Airline'), 'AirlineMode');
const Album = page(() => import('./modes/Album'), 'Album');
const ConquestMode = page(() => import('./modes/Conquest'), 'ConquestMode');
const loadMapGames = () => import('./modes/MapGames');
const BordersMode = page(loadMapGames, 'BordersMode');
const FingerMode = page(loadMapGames, 'FingerMode');
const PinMode = page(loadMapGames, 'PinMode');
const FranceMode = page(() => import('./modes/France'), 'FranceMode');
const loadFun = () => import('./modes/Fun');
const DuelMode = page(loadFun, 'DuelMode');
const HigherMode = page(loadFun, 'HigherMode');
const TourMode = page(loadFun, 'TourMode');
const GhostMode = page(() => import('./modes/Ghost'), 'GhostMode');
const GuessMode = page(() => import('./modes/Guess'), 'GuessMode');
const NatureMode = page(() => import('./modes/Nature'), 'NatureMode');
const loadPages = () => import('./modes/Pages');
const Archives = page(loadPages, 'Archives');
const Atlas = page(loadPages, 'Atlas');
const Desk = page(loadPages, 'Desk');
const Passport = page(loadPages, 'Passport');
const Shop = page(loadPages, 'Shop');
const loadQuiz = () => import('./modes/Quiz');
const QuizMode = page(loadQuiz, 'QuizMode');
const SortMode = page(loadQuiz, 'SortMode');

function parse() {
  const [route, q = ''] = window.location.hash.replace(/^#\/?/, '').split('?');
  const p = new URLSearchParams(q);
  return { route, date: p.get('d'), code: p.get('c') };
}
const PAGES = [
  { route: 'conquete', name: L('Conquête', 'Conquest') }, { route: 'album', name: 'Album' }, { route: 'passeport', name: L('Passeport', 'Passport') }, { route: 'comptoir', name: L('Comptoir', 'Desk') }, { route: 'atlas', name: 'Atlas' }, { route: 'boutique', name: L('Boutique', 'Shop') }, { route: 'archives', name: 'Archives' },
];

export default function App() {
  const [at, setAt] = useState(parse);
  const [menu, setMenu] = useState(false);
  const [sound, setSound] = useState(false);
  const { muted } = useMixer();
  useStore(30_000);
  useEffect(() => {
    const on = () => (setAt(parse()), setMenu(false), window.scrollTo(0, 0));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // La musique et la mer reprennent au premier geste si elles étaient allumées.
  useEffect(() => {
    const start = () => {
      if (musicWanted()) startMusic();
      if (seaWanted()) startSea();
    };
    window.addEventListener('pointerdown', start, { once: true });
    return () => window.removeEventListener('pointerdown', start);
  }, []);
  const go = (to: string) => void (window.location.hash = `/${to}`);
  const meta = MODE_BY_ROUTE[at.route];
  setPlayDate(meta?.daily ? at.date : null);
  const key = `${at.route}-${at.date ?? ''}${at.code ?? ''}`;
  const title = meta?.name ?? PAGES.find((p) => p.route === at.route)?.name;
  useEffect(() => void (document.title = title ? `${title}, ${L('Escales', 'Stopovers')}` : L('Escales', 'Stopovers')), [title]);
  const bag = packs();
  // Pastilles du menu : ce qui attend d'être ramassé.
  const news: Record<string, number> = { comptoir: deskNews() + days().gifts.length, album: bag.plain + bag.fine + bag.royal, conquete: income() > 0 && reserve() >= Math.max(1, income() * hold() * 0.5) ? 1 : 0 };
  const flame = streak();
  // À l'accueil : tour de rose des vents et cadeaux de saison.
  const gifts = spinsLeft() + seasonReady();

  const screen = () => {
    if (meta) {
      switch (meta.key) {
        case 'conquest': return <ConquestMode meta={meta} go={go} />;
        case 'trek': return <TrekMode meta={meta} />;
        case 'boss': return <SealMode meta={meta} go={go} />;
        case 'airline': return <AirlineMode meta={meta} go={go} />;
        case 'france': return <FranceMode meta={meta} />;
        case 'nature': return <NatureMode meta={meta} />;
        case 'ghost': return <GhostMode meta={meta} />;
        case 'friend': return <FriendMode key={key} meta={meta} code={at.code} go={go} />;
        case 'borders': return <BordersMode key={key} meta={meta} />;
        case 'finger': return <FingerMode key={key} meta={meta} />;
        case 'pin': return <PinMode key={key} meta={meta} />;
        case 'flags': case 'capitals': case 'odd': case 'taste': case 'hello': case 'beast': case 'feast': return <QuizMode key={key} meta={meta} />;
        case 'sort': return <SortMode key={key} meta={meta} />;
        case 'higher': return <HigherMode key={key} meta={meta} />;
        case 'tour': return <TourMode key={key} meta={meta} />;
        case 'duel': return <DuelMode key={key} meta={meta} />;
        default: return <GuessMode key={key} meta={meta} />;
      }
    }
    switch (at.route) {
      case 'passeport': return <Passport go={go} />;
      case 'album': return <Album go={go} />;
      case 'comptoir': return <Desk />;
      case 'atlas': return <Atlas />;
      case 'boutique': return <Shop />;
      case 'archives': return <Archives go={go} />;
      default: return <Home go={go} />;
    }
  };
  return (
    <>
      <nav className="sticky top-0 z-50 border-b-2 border-[#10243a] bg-sea-deep text-white" aria-label="Menu">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4">
          <button className="relative mr-4 font-head text-3xl font-extrabold tracking-tight" onClick={() => go('')} data-testid="home">{L('Escales', 'Stopovers')}{gifts > 0 && at.route !== '' && <span className="absolute left-full top-0 ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffc93c] px-1 font-gauge text-xs font-bold tracking-normal text-[#10243a]">{gifts}</span>}</button>
          <div className="hidden flex-1 lg:flex">
            {PAGES.map((p) => <button key={p.route} onClick={() => (sfx.click(), go(p.route))} aria-current={at.route === p.route ? 'page' : undefined} className={`relative whitespace-nowrap px-2.5 py-2 text-lg font-semibold xl:px-3 ${at.route === p.route ? 'text-sun' : 'hover:text-sun'}`}>{p.name}{news[p.route] > 0 && <span className="absolute -right-1 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffc93c] px-1 text-xs font-bold text-[#10243a]">{news[p.route]}</span>}</button>)}
          </div>
          <span className="ml-auto" />
          <button className="mr-2 flex items-center gap-1 px-1 font-gauge hover:text-sun" onClick={() => (sfx.click(), go('comptoir'))} title={L('Série de jours', 'Day streak')} data-testid="flame"><Flame n={flame} className="h-10 w-8" />{flame}</button>
          <span className="mr-2 hidden border-l-2 border-white/25 whitespace-nowrap pl-3 font-gauge sm:block lg:hidden xl:block">{num(miles())} mi</span>
          <button className="p-1.5 sm:p-2.5 font-semibold hover:text-sun" onClick={() => setLang(getLang() === 'fr' ? 'en' : 'fr')} aria-label={L('Switch to English', 'Passer en français')} data-testid="lang">{L('EN', 'FR')}</button>
          <button className="p-1.5 sm:p-2.5 hover:text-sun" onClick={() => (sfx.click(), setSound(true))} aria-label={L('Réglages du son', 'Sound settings')} title={L('Sons', 'Sound')} data-testid="sound">{muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}</button>
          <a className="p-1.5 sm:p-2.5 hover:text-sun" href={portalUrl()} aria-label={L('Retour au portail des jeux', 'Back to the games portal')} title={L('Portail des jeux', 'Games portal')} data-testid="portal-link"><Gamepad2 className="h-6 w-6" /></a>
          <button className="p-1.5 sm:p-2.5 lg:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} data-testid="burger">{menu ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}</button>
        </div>
        {menu && (
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t-2 border-[#10243a] bg-sea-deep px-4 py-4 lg:hidden">
            <div className="grid grid-cols-2 gap-x-4">{PAGES.map((p) => <button key={p.route} className="py-2 text-left font-head text-2xl font-bold" onClick={() => go(p.route)}>{p.name}{news[p.route] > 0 && ` (${news[p.route]})`}</button>)}</div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 border-t-2 border-white/25 pt-3">{MODES.map((m) => <button key={m.key} className="py-1.5 text-left text-lg" onClick={() => go(m.route)}>{m.name}{m.daily && dailyDone(m.key) ? ' ✓' : ''}</button>)}</div>
          </div>
        )}
      </nav>
      <main className="relative z-[1] overflow-x-clip"><Suspense fallback={<div className="min-h-[80vh]" />}>{screen()}</Suspense></main>
      <footer className="relative z-[1] bg-sea-deep px-4 py-8 text-center text-white/90">
        <p><a href={portalUrl()} className="text-lg font-semibold underline underline-offset-4">{L('Voir les autres jeux de La Borne', 'See the other games on La Borne')}</a></p>
        <p className="mx-auto mt-3 max-w-3xl">{L('Cartes et villes : Natural Earth. Fiches : world-countries (ODbL) et Banque mondiale (CC BY 4.0). Drapeaux : flag-icons. Départements : IGN et INSEE, via france-geojson (Licence ouverte). Les tracés suivent ces sources et ne prennent position sur aucun différend.', 'Maps and cities: Natural Earth. Country files: world-countries (ODbL) and the World Bank (CC BY 4.0). Flags: flag-icons. French departments: IGN and INSEE, via france-geojson (Licence Ouverte). Borders follow these sources and take no position on any dispute.')}</p>
      </footer>
      <SoundPanel open={sound} onClose={() => setSound(false)} />
      <LiveToast go={go} />
      <SeasonDecor />
      <FeatToast />
    </>
  );
}
