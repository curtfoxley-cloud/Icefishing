// The sign over the fish fry: a tavern sign on two chains, with a very willing walleye.
const bulbs = [];
for (let i = 0; i < 15; i++) bulbs.push([30 + i * 20, 30], [30 + i * 20, 150]);
for (let i = 1; i < 6; i++) bulbs.push([30, 30 + i * 20], [310, 30 + i * 20]);
const steam = x => `<path d="M${x} 62c-6-6 6-9 0-16" fill="none" stroke="#cfdce4" stroke-width="3" stroke-linecap="round" opacity=".75"/>`;
export const SIGN = `<svg viewBox="0 0 340 166" role="img" aria-label="A tavern sign. A walleye in a chef hat sits in a frying pan and holds up a fork, next to the words Fish Fry">
<path d="M70 0v22M270 0v22" stroke="#8b98a3" stroke-width="5" stroke-dasharray="7 4"/>
<rect x="16" y="16" width="308" height="148" rx="18" fill="#5a1a14"/><rect x="21" y="21" width="298" height="138" rx="14" fill="#b32d20"/><rect x="40" y="40" width="260" height="100" rx="9" fill="#1d5266"/>
${bulbs.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${i % 2 ? '#ffd873' : '#fff6d6'}"/>`).join('')}
<g font-family="'National Park',sans-serif" font-weight="850" text-anchor="middle"><g font-size="47" fill="#ffc94f" stroke="#7a2a10" stroke-width="5" paint-order="stroke" stroke-linejoin="round"><text x="236" y="85" textLength="106" lengthAdjust="spacingAndGlyphs">FISH</text><text x="236" y="126" textLength="106" lengthAdjust="spacingAndGlyphs">FRY</text></g></g>
${steam(180)}
<path d="M150 119l37-9" stroke="#101a21" stroke-width="10" stroke-linecap="round"/><ellipse cx="108" cy="121" rx="55" ry="15" fill="#101a21" stroke="#8fa3b0" stroke-width="1.500"/><ellipse cx="108" cy="118" rx="47" ry="9.500" fill="#e2a02c"/>
<path d="M84 114C60 112 50 96 56 76L44 62C54 60 60 62 64 66C66 58 72 54 78 52L74 78C74 92 80 100 90 104Z" fill="#a87b22" stroke="#6f5215" stroke-width="1.500" stroke-linejoin="round"/><path d="M44 62C54 60 60 62 64 66L58 74Z" fill="#fff"/>
<path d="M84 66C70 82 74 108 88 120H128C142 108 146 82 132 66C122 56 94 56 84 66Z" fill="#c2982f"/><path d="M93 84C88 100 92 112 98 120H118C124 112 128 100 123 84Z" fill="#f6ebc6"/>
<path d="M77 92l9-3 6 4-7 4 6 4-11 0ZM139 92l-9-3-6 4 7 4-6 4 11 0Z" fill="#6f5215" opacity=".55"/><path d="M77 90C66 88 62 96 66 106C72 106 78 104 81 100ZM139 88C150 82 156 76 158 70" fill="#a87b22" stroke="#a87b22" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M159 78V48M152 44v9c0 8 14 8 14 0v-9M159 43v10" fill="none" stroke="#e3eaef" stroke-width="3.400" stroke-linecap="round"/>
<circle cx="95" cy="75" r="11" fill="#fff"/><circle cx="121" cy="75" r="11" fill="#fff"/><circle cx="98" cy="77" r="5" fill="#14202a"/><circle cx="117" cy="73" r="5" fill="#14202a"/>
<path d="M92 92C100 104 116 104 124 92Z" fill="#7a1f1c"/><path d="M103 99c4-3 9-3 12 0-2 9-10 9-12 0Z" fill="#f08a8a"/><path d="M96 92l3 5 3-5zM114 92l3 5 3-5z" fill="#fff"/>
<path d="M88 62L86 50C74 46 80 32 91 36C96 25 119 25 124 36C136 32 142 46 130 50L128 62C116 57 100 57 88 62Z" fill="#fff" stroke="#c5d0d8" stroke-width="2"/>
<path d="M60 116c-3-5 2-9 6-6 1-6 10-5 9 1 5 0 5 7 0 8H64c-2 0-4-1-4-3Z" fill="#f2f6ea"/><path d="M140 118l12-9 5 7-9 7Z" fill="#ffd93b" stroke="#c99a12" stroke-width="1.500"/>
</svg>`;
