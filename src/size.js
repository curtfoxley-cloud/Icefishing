// A fish's length and weight in words
export const inches = n => { const q = Math.round(n * 4), w = q >> 2, f = ['', '¼', '½', '¾'][q & 3]; return `${w}${f}″`; };
export const pounds = w => { const oz = Math.max(1, Math.round(w * 16)); return oz < 16 ? `${oz} oz` : `${oz >> 4} lb${oz & 15 ? ` ${oz & 15} oz` : ''}`; };
