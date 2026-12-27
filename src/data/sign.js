// The sign over the fish fry: painted plywood on two posts, cut out around the picture. A walleye in a
// plaid hat comes up through a hole in the ice with the good news.
const BODY = 'M203 66C186 34 128 28 108 74C90 118 96 172 126 214L148 206C136 172 146 142 172 122C184 118 194 112 197 104L166 92Z';
const TAIL = 'M126 210C112 224 94 232 78 252C98 256 118 252 136 242C152 254 172 258 190 250C178 236 164 220 148 206Z';
const FIN = 'M112 66L78 54L92 82L62 84L85 106L58 116L85 132L66 150L93 156L84 174L106 176C94 142 96 104 112 66Z';
const SCROLL = 'M196 104H294V200C294 208 284 208 284 200H186C186 210 198 212 198 202Z';
const HAT = 'M106 72C96 36 120 8 152 14C178 18 188 34 188 48C160 38 130 48 106 72Z';
const SPLASH = ['M70 236C40 226 26 202 34 182C56 190 72 210 76 234Z', 'M58 246C34 250 18 240 14 226C32 220 50 230 62 242Z', 'M206 236C208 220 220 208 238 210C240 226 228 238 210 242Z', 'M222 246C234 230 254 226 268 234C262 250 242 256 224 252Z'];
const ICE = 'M10 262C10 238 60 230 150 230S290 238 290 262V292H10Z';
const all = [BODY, TAIL, FIN, SCROLL, HAT, ICE, ...SPLASH].map(d => `<path d="${d}"/>`).join('');
const drops = [[44, 164, 28], [20, 196, -12], [236, 220, 12]].map(([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0-10C7 0 6 8 0 8S-7 0 0-10Z"/>`).join('');
export const SIGN = `<svg viewBox="-8 -8 316 308" role="img" aria-label="A painted plywood sign. A walleye in a plaid hat leaps from a hole in the ice and holds up a scroll that says Fish Fry Today">
<path d="M88 0h15v300H88zM214 0h15v300h-15z" fill="#a9763e"/><path d="M92 0v300M219 0v300" stroke="#7e5426" stroke-width="2"/>
<g stroke-linejoin="round" stroke-linecap="round"><g fill="#b88a50" stroke="#b88a50" stroke-width="27" transform="translate(2 3)">${all}</g><g fill="#fbfaf4" stroke="#fbfaf4" stroke-width="25">${all}</g>
<g stroke="#15181b" stroke-width="5">
<path d="${ICE}" fill="#d3ecf6"/><ellipse cx="146" cy="258" rx="104" ry="17" fill="#2c8fc4"/>
<g fill="#58b9e6">${SPLASH.map(d => `<path d="${d}"/>`).join('')}<g stroke-width="4">${drops}</g></g>
<path d="${FIN}" fill="#f08a2c"/><path d="M106 72L84 60M100 88L70 88M97 106L66 114M98 128L74 146M101 150L90 168" fill="none" stroke-width="3"/>
<path d="${TAIL}" fill="#f08a2c"/><path d="M92 247L132 220M112 249L138 222M160 251L146 222M176 250L152 222" fill="none" stroke-width="3"/><path d="M78 252C98 256 112 253 122 249L104 234C94 240 86 244 78 252Z" fill="#fff" stroke-width="4"/>
<path d="${BODY}" fill="#c9a02c"/></g>
<path d="M166 94L193 105C189 111 180 116 170 120C144 140 134 172 145 204L137 207C122 170 128 120 166 94Z" fill="#fff4d2"/>
<g fill="#7d6414"><path d="M103 104l17 5-18 9ZM101 134l18 4-15 9ZM109 164l16 1-11 11Z"/><circle cx="125" cy="98" r="2.5"/><circle cx="130" cy="118" r="2.5"/><circle cx="124" cy="150" r="2.5"/><circle cx="122" cy="126" r="2"/></g>
<path d="M166 92L197 104C190 88 194 76 203 66C186 72 172 80 166 92Z" fill="#8c1f22" stroke="#15181b" stroke-width="5"/><path d="M172 91C180 84 190 88 193 100Z" fill="#f28a90"/><path d="M181 77l4 9 5-13zM182 98l4-8 4 11z" fill="#fff" stroke="#15181b" stroke-width="2"/>
<path d="M134 74C140 86 140 98 132 108M146 100c5 3 8 7 9 12M138 112c5 2 8 5 9 9" fill="none" stroke="#15181b" stroke-width="4"/>
<circle cx="158" cy="65" r="14.5" fill="#fff" stroke="#15181b" stroke-width="5"/><circle cx="163" cy="67" r="6.5" fill="#15181b"/><circle cx="165" cy="64" r="2.2" fill="#fff"/>
<path d="${HAT}" fill="#c9302a"/><path d="M118 28L176 26M108 46L150 42M128 18L122 58M150 14L146 44M170 20L168 42" stroke="#15181b" stroke-width="7" opacity=".55"/><path d="${HAT}" fill="none" stroke="#15181b" stroke-width="5"/>
<path d="M102 76C120 44 162 30 191 46C197 52 192 60 184 57C160 49 134 56 114 82C106 88 98 84 102 76Z" fill="#f3ead6" stroke="#15181b" stroke-width="5"/><path d="M102 78C92 92 92 108 100 116C112 116 118 100 116 82Z" fill="#c9302a" stroke="#15181b" stroke-width="5"/>
<path d="M196 104H294V200H196Z" fill="#fffdf5" stroke="#15181b" stroke-width="5"/><path d="M294 200C294 212 280 212 280 200H186C182 214 196 216 198 204" fill="#e9e2cd" stroke="#15181b" stroke-width="5"/>
<path d="M150 134C166 120 186 116 206 122C212 126 208 132 202 131C212 134 212 141 204 141C211 145 208 152 200 150C204 156 198 160 191 157C176 160 160 154 150 134Z" fill="#f08a2c" stroke="#15181b" stroke-width="5"/><path d="M202 131L182 131M204 141L183 139M200 150L182 147" stroke="#15181b" stroke-width="3" fill="none"/></g>
<g font-family="'National Park',sans-serif" font-weight="850" font-size="31" fill="#15181b" text-anchor="middle"><text x="252" y="135" transform="rotate(-4 252 135)">Fish</text><text x="253" y="162" transform="rotate(3 253 162)">Fry</text><text x="246" y="191" transform="rotate(-3 246 191)" textLength="86" lengthAdjust="spacingAndGlyphs">Today!</text></g>
</svg>`;
