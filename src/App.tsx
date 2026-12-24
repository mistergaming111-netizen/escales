import { Gamepad2, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FeatToast, num, SoundPanel } from './components/ui';
import { MODE_BY_ROUTE, MODES } from './data/modes';
import { sfx } from './lib/audio';
import { getLang, L, setLang } from './lib/i18n';
import { useMixer } from './lib/mixer';
import { musicWanted, seaWanted, startMusic, startSea } from './lib/music';
import { portalUrl } from './lib/portal';
import { setPlayDate } from './lib/random';
import { dailyDone, deskNews, miles, useStore } from './lib/storage';
import { BordersMode, FingerMode, PinMode } from './modes/MapGames';
import { DuelMode, HigherMode, TourMode } from './modes/Fun';
import { GuessMode } from './modes/Guess';
import { Home } from './modes/Home';
import { Archives, Atlas, Desk, Passport, Shop } from './modes/Pages';
import { QuizMode, SortMode } from './modes/Quiz';

function parse() {
  const [route, q = ''] = window.location.hash.replace(/^#\/?/, '').split('?');
  return { route, date: new URLSearchParams(q).get('d') };
}
const PAGES = [
  { route: 'passeport', name: L('Passeport', 'Passport') }, { route: 'comptoir', name: L('Comptoir', 'Travel desk') }, { route: 'atlas', name: 'Atlas' }, { route: 'boutique', name: L('Boutique', 'Shop') }, { route: 'archives', name: 'Archives' },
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
  const key = `${at.route}-${at.date ?? ''}`;
  const title = meta?.name ?? PAGES.find((p) => p.route === at.route)?.name;
  useEffect(() => void (document.title = title ? `${title}, ${L('Escales', 'Stopovers')}` : L('Escales', 'Stopovers')), [title]);
  const news = deskNews();

  const screen = () => {
    if (meta) {
      switch (meta.key) {
        case 'borders': return <BordersMode key={key} meta={meta} />;
        case 'finger': return <FingerMode key={key} meta={meta} />;
        case 'pin': return <PinMode key={key} meta={meta} />;
        case 'flags': case 'capitals': case 'odd': return <QuizMode key={key} meta={meta} />;
        case 'sort': return <SortMode key={key} meta={meta} />;
        case 'higher': return <HigherMode key={key} meta={meta} />;
        case 'tour': return <TourMode key={key} meta={meta} />;
        case 'duel': return <DuelMode key={key} meta={meta} />;
        default: return <GuessMode key={key} meta={meta} />;
      }
    }
    switch (at.route) {
      case 'passeport': return <Passport go={go} />;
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
          <button className="mr-4 font-head text-3xl font-extrabold tracking-tight" onClick={() => go('')} data-testid="home">{L('Escales', 'Stopovers')}</button>
          <div className="hidden flex-1 md:flex">
            {PAGES.map((p) => <button key={p.route} onClick={() => (sfx.click(), go(p.route))} aria-current={at.route === p.route ? 'page' : undefined} className={`relative px-3.5 py-2 text-lg font-semibold ${at.route === p.route ? 'text-sun' : 'hover:text-sun'}`}>{p.name}{p.route === 'comptoir' && news > 0 && <span className="absolute -right-1.5 top-0 flex h-5 w-5 items-center justify-center rounded-full bg-[#ffc93c] text-xs font-bold text-[#10243a]">{news}</span>}</button>)}
          </div>
          <span className="ml-auto" />
          <span className="mr-1 hidden font-gauge sm:block">{num(miles())} mi</span>
          <button className="p-2.5 font-semibold hover:text-sun" onClick={() => setLang(getLang() === 'fr' ? 'en' : 'fr')} aria-label={L('Switch to English', 'Passer en français')} data-testid="lang">{L('EN', 'FR')}</button>
          <button className="p-2.5 hover:text-sun" onClick={() => (sfx.click(), setSound(true))} aria-label={L('Réglages du son', 'Sound settings')} title={L('Sons', 'Sound')} data-testid="sound">{muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}</button>
          <a className="p-2.5 hover:text-sun" href={portalUrl()} aria-label={L('Retour au portail des jeux', 'Back to the games portal')} title={L('Portail des jeux', 'Games portal')} data-testid="portal-link"><Gamepad2 className="h-6 w-6" /></a>
          <button className="p-2.5 md:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} data-testid="burger">{menu ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}</button>
        </div>
        {menu && (
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t-2 border-[#10243a] bg-sea-deep px-4 py-4 md:hidden">
            <div className="grid grid-cols-2 gap-x-4">{PAGES.map((p) => <button key={p.route} className="py-2 text-left font-head text-2xl font-bold" onClick={() => go(p.route)}>{p.name}{p.route === 'comptoir' && news > 0 && ` (${news})`}</button>)}</div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 border-t-2 border-white/25 pt-3">{MODES.map((m) => <button key={m.key} className="py-1.5 text-left text-lg" onClick={() => go(m.route)}>{m.name}{m.daily && dailyDone(m.key) ? ' ✓' : ''}</button>)}</div>
          </div>
        )}
      </nav>
      <main className="overflow-x-clip">{screen()}</main>
      <footer className="bg-sea-deep px-4 py-8 text-center text-white/90">
        <p><a href={portalUrl()} className="text-lg font-semibold underline underline-offset-4">{L('Voir les autres jeux de La Borne', 'See the other games on La Borne')}</a></p>
        <p className="mx-auto mt-3 max-w-3xl">{L('Cartes : Natural Earth. Fiches : world-countries (ODbL) et Banque mondiale (CC BY 4.0). Drapeaux : flag-icons. Les tracés suivent ces sources et ne prennent position sur aucun différend.', 'Maps: Natural Earth. Country files: world-countries (ODbL) and the World Bank (CC BY 4.0). Flags: flag-icons. Borders follow these sources and take no position on any dispute.')}</p>
      </footer>
      <SoundPanel open={sound} onClose={() => setSound(false)} />
      <FeatToast />
    </>
  );
}
