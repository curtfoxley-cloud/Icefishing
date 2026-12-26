// Pull tabs. A ticket has three tabs with three pictures behind each. Three alike under one
// tab wins what that picture pays. Every design has the same odds, and they are on the rack.
//
// pay    dollars. chance: out of 1,000 tickets. The rest win nothing
export const TAB = { price: 2, take: [10, 20] };
export const PRIZES = [{ pay: 2, chance: 180 }, { pay: 5, chance: 100 }, { pay: 10, chance: 40 }, { pay: 25, chance: 12 }, { pay: 50, chance: 5 }];
export const back = PRIZES.reduce((a, p) => a + p.pay * p.chance, 0) / 1000;       // what a ticket pays back on average
export const winners = PRIZES.reduce((a, p) => a + p.chance, 0) / 1000;
// Small pictures in a 40 by 40 box
const ART = {
  pine: '<path d="M20 3L30 17H25L33 28H7L15 17H10Z" fill="#2f6b4a"/><path d="M17 28h6v8h-6z" fill="#7a5236"/>',
  mitt: '<path d="M12 28V13a7 7 0 0 1 14 0v5l3-3a3.6 3.6 0 0 1 5 5l-8 9Z" fill="#c8452f"/><path d="M10 28h18v7H10z" fill="#f4efe2" stroke="#c9bfa6" stroke-width="1.4"/>',
  mug: '<path d="M8 13h20v17a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="#3f6f9f"/><path d="M28 17h3a4 4 0 0 1 4 4v3a4 4 0 0 1-4 4h-3" fill="none" stroke="#3f6f9f" stroke-width="3"/><path d="M8 13h20v4H8z" fill="#4a2f20"/><path d="M14 9q-2-3 0-6M21 9q-2-3 0-6" fill="none" stroke="#93a5b3" stroke-width="2" stroke-linecap="round"/>',
  bobber: '<path d="M20 2v6M20 32v6" stroke="#35434f" stroke-width="2.6" stroke-linecap="round"/><path d="M8 20a12 12 0 0 1 24 0Z" fill="#d8402c"/><path d="M8 20a12 12 0 0 0 24 0Z" fill="#fbf8ef" stroke="#b9b09a" stroke-width="1.2"/>',
  flake: '<path d="M20 4v32M6 12l28 16M34 12L6 28M15 7l5 4 5-4M15 33l5-4 5 4M6 18l6-2-1-6M34 22l-6 2 1 6M34 18l-6-2 1-6M6 22l6 2-1 6" fill="none" stroke="#2f7fb0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  loon: '<path d="M4 27C10 18 21 18 30 22C36 24 38 27 37 29C30 35 12 35 4 27Z" fill="#17232c"/><path d="M12 23l2 1M17 22l2 1M22 23l2 1M27 25l2 1M14 27l2 1M20 27l2 1M26 29l2 1" stroke="#f3f6f7" stroke-width="2" stroke-linecap="round"/><path d="M9 25C6 18 8 14 8 10C9 4 18 3 20 9C21 14 16 17 17 23Z" fill="#17232c"/><path d="M9 9L1 11L9 13Z" fill="#2b3a44"/><path d="M8 17l9 1M8 20l9 1" stroke="#f3f6f7" stroke-width="1.7" stroke-dasharray="1.5 1"/><circle cx="13" cy="9" r="1.9" fill="#d8331f"/>',
  walleye: '<path d="M2 21C8 13 20 12 29 18L38 12L36 21L38 30L29 24C20 29 8 28 2 21Z" fill="#b8902f"/><path d="M2 21C9 27 20 28 29 24C20 23 9 23 2 21Z" fill="#f2e7c0"/><path d="M11 14.5Q12 7 16 7L23 14.5Z" fill="#8a6a22"/><path d="M13 13l1-5M16 13V8M19 13l-1-4" stroke="#d9b65c" stroke-width="1"/><path d="M14 17h2M19 18h2M24 20h2M17 21h2" stroke="#6d5117" stroke-width="2" stroke-linecap="round"/><circle cx="7.5" cy="19" r="2.7" fill="#eef3ea"/><circle cx="7.5" cy="19" r="1.2" fill="#27313a"/>',
  eelpout: '<path d="M3 17C5 11 13 10 18 14C24 18 28 27 37 26C38 29 35 32 30 31C21 31 17 24 11 24C6 24 2 22 3 17Z" fill="#7a6a3c"/><path d="M17 13C24 14 29 23 37 25" fill="none" stroke="#5a4c28" stroke-width="3" stroke-linecap="round"/><path d="M10 15l1 1M14 18l1 1M18 21l1 1M22 25l1 1M13 13l1 0M27 28l1 0" stroke="#463a1c" stroke-width="2.4" stroke-linecap="round"/><path d="M6 23q0 4-2 6" fill="none" stroke="#5a4c28" stroke-width="1.8" stroke-linecap="round"/><path d="M12 24q3 6 7 5l-2-5Z" fill="#94834f"/><circle cx="7" cy="15.5" r="1.7" fill="#17232c"/>'
};
const design = (name, hero, say, paper, ray, ink, tab) => ({ name, hero, say, paper, ray, ink, tab, art: ['pine', 'mitt', 'mug', hero === 'loon' ? 'flake' : 'bobber', hero].map(k => ART[k]) });
export const DESIGNS = {
  loon: design('Loon Shot', 'loon', 'It calls when it feels like it', '#1f6f78', '#2b8790', '#fff3d6', '#f0b545'),
  walleye: design('Old Marble Eyes', 'walleye', 'Best after sundown', '#8a2f22', '#a5402f', '#ffe9b8', '#e9a83a'),
  eelpout: design('Eelpout Payout', 'eelpout', 'Ugly. Good, though', '#3f4a2a', '#54623a', '#f4ecc8', '#d97a3a')
};
