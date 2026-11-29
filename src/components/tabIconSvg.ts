/**
 * Icone della barra in basso (viewBox 24 × 24), legate all'acqua.
 * Ogni icona ha la versione a contorno (tab non attiva) e quella piena (tab attiva).
 * `C` viene sostituito con il colore; le parti "scavate" usano una maschera,
 * così funzionano anche come immagini template sulla barra nativa.
 */
export type TabIconName = 'oggi' | 'storico' | 'traguardi' | 'profilo';

const S = 'stroke="C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const DROP = 'M12 3.2C12 3.2 5.6 9.8 5.6 14.4a6.4 6.4 0 0 0 12.8 0C18.4 9.8 12 3.2 12 3.2Z';
const WAVE = 'M8.6 14.6c1.1 0 1.1-.9 2.2-.9s1.1.9 2.2.9 1.1-.9 2.2-.9';

const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${body}</svg>`;

export const TAB_ICONS: Record<TabIconName, { off: string; on: string }> = {
  // goccia: a riposo con un'onda, attiva piena con l'onda scavata
  oggi: {
    off: svg(`<path d="${DROP}" ${S}/><path d="${WAVE}" ${S} stroke-width="1.6"/>`),
    on: svg(
      `<defs><mask id="sipp-tab-oggi"><rect width="24" height="24" fill="white"/><path d="${WAVE}" stroke="black" stroke-width="1.7" stroke-linecap="round" fill="none"/></mask></defs>` +
        `<path d="${DROP}" fill="C" stroke="C" stroke-width="1.4" stroke-linejoin="round" mask="url(#sipp-tab-oggi)"/>`
    ),
  },
  // tre provette con l'acqua a livelli diversi (come le provette della settimana)
  storico: {
    off: svg(
      `<rect x="2.9" y="3.6" width="4.2" height="16.8" rx="2.1" ${S} stroke-width="1.6"/><rect x="9.9" y="3.6" width="4.2" height="16.8" rx="2.1" ${S} stroke-width="1.6"/><rect x="16.9" y="3.6" width="4.2" height="16.8" rx="2.1" ${S} stroke-width="1.6"/>` +
        `<rect x="4.3" y="13.2" width="1.4" height="5.8" rx="0.7" fill="C"/><rect x="11.3" y="8.4" width="1.4" height="10.6" rx="0.7" fill="C"/><rect x="18.3" y="11" width="1.4" height="8" rx="0.7" fill="C"/>`
    ),
    on: svg(
      `<rect x="2.9" y="3.6" width="4.2" height="16.8" rx="2.1" ${S} stroke-width="1.6"/><rect x="9.9" y="3.6" width="4.2" height="16.8" rx="2.1" ${S} stroke-width="1.6"/><rect x="16.9" y="3.6" width="4.2" height="16.8" rx="2.1" ${S} stroke-width="1.6"/>` +
        `<path d="M2.9 12.4h4.2v5.9a2.1 2.1 0 0 1-4.2 0Z" fill="C"/><path d="M9.9 7.6h4.2v10.7a2.1 2.1 0 0 1-4.2 0Z" fill="C"/><path d="M16.9 10.2h4.2v8.1a2.1 2.1 0 0 1-4.2 0Z" fill="C"/>`
    ),
  },
  // medaglia con nastro a V e goccia al centro
  traguardi: {
    off: svg(
      `<path d="M7.6 3.2l3.3 6.3M16.4 3.2l-3.3 6.3" ${S}/><circle cx="12" cy="15" r="5.6" ${S}/>` +
        `<path d="M12 11.9s-2.1 2.3-2.1 3.6a2.1 2.1 0 0 0 4.2 0c0-1.3-2.1-3.6-2.1-3.6Z" fill="C"/>`
    ),
    on: svg(
      `<defs><mask id="sipp-tab-traguardi"><rect width="24" height="24" fill="white"/><path d="M12 11.6s-2.3 2.5-2.3 3.9a2.3 2.3 0 0 0 4.6 0c0-1.4-2.3-3.9-2.3-3.9Z" fill="black"/></mask></defs>` +
        `<path d="M6.4 2.6h3.2l3.1 6.4h-3.2ZM17.6 2.6h-3.2l-3.1 6.4h3.2Z" fill="C"/>` +
        `<circle cx="12" cy="15.2" r="6.4" fill="C" mask="url(#sipp-tab-traguardi)"/>`
    ),
  },
  // profilo
  profilo: {
    off: svg(`<circle cx="12" cy="8.4" r="3.7" ${S}/><path d="M5 20.3c.9-3.7 3.7-5.8 7-5.8s6.1 2.1 7 5.8" ${S}/>`),
    on: svg(`<circle cx="12" cy="8.4" r="4.4" fill="C"/><path d="M4.4 20.6c.8-4.3 3.9-6.8 7.6-6.8s6.8 2.5 7.6 6.8Z" fill="C"/>`),
  },
};

export const tabIconXml = (name: TabIconName, active: boolean, color: string) =>
  TAB_ICONS[name][active ? 'on' : 'off'].replace(/="C"/g, `="${color}"`);
