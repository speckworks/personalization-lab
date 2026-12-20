// The fake catalogue for the demo storefront. Every illustration is an original drawing
// in inline SVG, so there are no photos to license and nothing to download.
// The gradients (#chrome, #lacOrange, ...) are defined once in the <svg> at the top of index.html.

const svg = (inner) =>
  `<svg viewBox="0 0 200 150" role="presentation" aria-hidden="true" focusable="false">${inner}</svg>`;
const floorShadow = (rx = 56) => `<ellipse cx="100" cy="140" rx="${rx}" ry="6" fill="#1a0c04" opacity=".32"/>`;
const lines = (angles, attrs) => angles.map((a) => `<line ${attrs} transform="rotate(${a} 100 70)"/>`).join('');
const grille = (x) =>
  `<rect x="${x}" y="68" width="40" height="34" rx="2" fill="#8c8a3a" stroke="#4a4a14" stroke-width="1.5"/>` +
  Array.from({ length: 8 }, (_, i) => `<line x1="${x + 2}" x2="${x + 38}" y1="${72 + i * 4}" y2="${72 + i * 4}" stroke="#5c5a1c" stroke-width="1.2" opacity=".8"/>`).join('');

export const PRODUCTS = [
  {
    id: 'p1',
    cats: ['seating'],
    name: 'Lunar Pod Chair',
    price: 1240,
    tone: '#6f7d2a',
    blurb: 'Hangs from one chain and judges nobody.',
    art: svg(`
      ${floorShadow(48)}
      <line x1="100" y1="0" x2="100" y2="40" stroke="url(#chrome)" stroke-width="3.2" stroke-dasharray="4 2.6"/>
      <ellipse cx="100" cy="41" rx="10" ry="4.5" fill="url(#chrome)"/>
      <circle cx="100" cy="90" r="46" fill="url(#lacOrange)"/>
      <ellipse cx="100" cy="94" rx="29" ry="31" fill="#2a120a"/>
      <path d="M73 106 Q100 130 127 106 Q126 121 100 123 Q74 121 73 106Z" fill="#f2e3bf"/>
      <ellipse cx="100" cy="108" rx="24" ry="9" fill="#f7ecd0"/>
      <ellipse cx="100" cy="94" rx="29" ry="31" fill="none" stroke="url(#chrome)" stroke-width="3.6"/>
      <ellipse cx="80" cy="63" rx="14" ry="7" fill="#fff" opacity=".42" transform="rotate(-32 80 63)"/>`),
  },
  {
    id: 'p2',
    cats: ['seating'],
    name: 'Peacock Cane Chair',
    price: 890,
    tone: '#c9561e',
    blurb: 'Seats one person and one very large fan.',
    art: svg(`
      ${floorShadow(52)}
      <circle cx="100" cy="68" r="56" fill="#d8b073" stroke="#4a2810" stroke-width="4.5"/>
      <g fill="none" stroke="#8a5a2b" stroke-width="1.5">
        <circle cx="100" cy="68" r="45"/><circle cx="100" cy="68" r="34"/><circle cx="100" cy="68" r="23"/><circle cx="100" cy="68" r="12"/>
        ${lines([0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((a) => a - 2), 'x1="100" y1="12" x2="100" y2="124"').replaceAll('100 70', '100 68')}
      </g>
      <path d="M64 112 Q100 134 136 112 L131 124 Q100 141 69 124Z" fill="#b78647" stroke="#4a2810" stroke-width="3"/>
      <ellipse cx="100" cy="110" rx="33" ry="10" fill="#d6a964" stroke="#4a2810" stroke-width="3"/>
      <path d="M78 128 L70 142 M122 128 L130 142" stroke="#4a2810" stroke-width="4.5" stroke-linecap="round"/>`),
  },
  {
    id: 'p3',
    cats: ['hifi'],
    name: 'Hi-Fi Walnut Credenza',
    price: 1960,
    tone: '#d9a21b',
    blurb: 'Stores records. Also stores a turntable, a bar and a secret.',
    art: svg(`
      ${floorShadow(70)}
      <path d="M30 108 L36 140 L45 140 L43 108Z M170 108 L164 140 L155 140 L157 108Z" fill="#4a2810"/>
      <rect x="20" y="58" width="160" height="52" rx="5" fill="url(#walnutG)" stroke="#3a1d0b" stroke-width="2.5"/>
      <path d="M26 64 Q60 60 94 65 T174 63 M26 105 Q70 101 110 105 T174 104" fill="none" stroke="#3a1d0b" stroke-width="1" opacity=".35"/>
      ${grille(28)}${grille(132)}
      <rect x="74" y="66" width="52" height="38" rx="3" fill="#1d120b" stroke="#3a1d0b" stroke-width="1.5"/>
      <circle cx="100" cy="90" r="13" fill="#0c0806" stroke="#555" stroke-width="1"/><circle cx="100" cy="90" r="3.6" fill="url(#lacRed)"/>
      <path d="M118 74 L106 88" stroke="url(#chrome)" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="84" cy="72" r="3.3" fill="url(#chromeV)"/><circle cx="92" cy="72" r="3.3" fill="url(#chromeV)"/>`),
  },
  {
    id: 'p4',
    cats: ['lighting'],
    name: 'Fungus Floor Lamp',
    price: 420,
    tone: '#6b3a1c',
    blurb: 'Glows like a campfire, but indoors and legal.',
    art: svg(`
      <ellipse cx="100" cy="62" rx="78" ry="62" fill="url(#glowG)"/>
      ${floorShadow(30)}
      <ellipse cx="100" cy="140" rx="26" ry="5.5" fill="url(#chrome)"/>
      <rect x="96" y="62" width="8" height="78" fill="url(#chrome)"/>
      <path d="M50 66 Q48 14 100 14 Q152 14 150 66 Q125 56 100 56 Q75 56 50 66Z" fill="url(#lacRed)"/>
      <ellipse cx="100" cy="64" rx="48" ry="6.5" fill="#fff1b8"/>
      <ellipse cx="76" cy="33" rx="15" ry="6.5" fill="#fff" opacity=".45" transform="rotate(-24 76 33)"/>
      <circle cx="118" cy="30" r="3.4" fill="#fff1b8" opacity=".8"/><circle cx="127" cy="40" r="2.4" fill="#fff1b8" opacity=".8"/>`),
  },
  {
    id: 'p5',
    cats: ['seating'],
    name: 'Sunken Conversation Sofa',
    price: 3480,
    tone: '#2d7f78',
    blurb: 'Comes with a rug, a shag and a strong opinion.',
    art: svg(`
      <ellipse cx="100" cy="128" rx="82" ry="15" fill="#e0a526"/>
      <ellipse cx="100" cy="128" rx="82" ry="15" fill="none" stroke="#f1e4c3" stroke-width="3" stroke-dasharray="1.5 4" stroke-linecap="round"/>
      <rect x="30" y="52" width="140" height="44" rx="15" fill="#d4611f" stroke="#6a2808" stroke-width="2.5"/>
      <rect x="16" y="82" width="168" height="38" rx="13" fill="#e0742c" stroke="#6a2808" stroke-width="2.5"/>
      <rect x="10" y="64" width="30" height="58" rx="15" fill="#c9561e" stroke="#6a2808" stroke-width="2.5"/>
      <rect x="160" y="64" width="30" height="58" rx="15" fill="#c9561e" stroke="#6a2808" stroke-width="2.5"/>
      <g fill="#6a2808">${[56, 78, 100, 122, 144].map((x) => `<circle cx="${x}" cy="70" r="2.4"/>`).join('')}</g>
      <path d="M52 84 L148 84" stroke="#a8430f" stroke-width="1.4" stroke-dasharray="2 3"/>
      <path d="M34 120 L38 134 M166 120 L162 134" stroke="#4a2810" stroke-width="4.5" stroke-linecap="round"/>`),
  },
  {
    id: 'p6',
    cats: ['lighting', 'tables'],
    name: 'Lava Lamp Pedestal Table',
    price: 760,
    tone: '#5b2a4a',
    blurb: 'The lamp is included. The mood is not optional.',
    art: svg(`
      ${floorShadow(34)}
      <ellipse cx="100" cy="139" rx="28" ry="5.5" fill="url(#chrome)"/>
      <path d="M91 100 Q95 122 78 138 L122 138 Q105 122 109 100Z" fill="url(#chrome)"/>
      <path d="M36 88 Q36 98 100 104 Q164 98 164 88 L164 84 L36 84Z" fill="#bfae82"/>
      <ellipse cx="100" cy="84" rx="64" ry="13" fill="#f4ead0" stroke="#bfae82" stroke-width="1.5"/>
      <path d="M85 70 L115 70 L120 80 L80 80Z" fill="url(#chrome)"/>
      <path d="M92 20 L108 20 L115 70 L85 70Z" fill="#ff9a2e" opacity=".95"/>
      <circle cx="99" cy="60" r="7" fill="#d12a1d"/><circle cx="104" cy="42" r="4.6" fill="#d12a1d"/><circle cx="99" cy="29" r="3" fill="#d12a1d"/>
      <path d="M88 13 L112 13 L108 20 L92 20Z" fill="url(#chrome)"/>
      <path d="M95 24 L92 66" stroke="#fff" stroke-width="2" opacity=".45" stroke-linecap="round"/>`),
  },
];
