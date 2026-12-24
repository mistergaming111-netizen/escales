import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { getLang } from './lib/i18n';
import { applyLook } from './lib/look';
import { healStale, warm } from './lib/page';

document.documentElement.lang = getLang();
healStale('es:heal');
warm();
applyLook();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
