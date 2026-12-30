// What is in the mug on a flag-up day. Each effect starts at half strength when you
// pour and reaches full strength as you drink.
//   run    extra running speed        shaky  tremble on the line in a fight
//   sway   weave while running, rad   might  extra pull and extra wear on the fish
export const COFFEE = {
  dark: { name: 'Dark roast', color: '#1d0f08', run: 0.38, shaky: 1, sway: 0, might: 0, hint: 'Dark roast. Quick feet, shaky hands' },
  decaf: { name: 'Decaf', color: '#4a2a17', run: 0, shaky: 0, sway: 0, might: 0, hint: 'Decaf. It is warm, anyway' },
  kahlua: { name: 'Kahlúa', color: '#8a5f42', run: 0, shaky: 0, sway: 0.42, might: 0.45, hint: 'Kahlúa. Strong arms, wandering feet' }
};
