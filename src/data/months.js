export const MONTHS = {
  dec: { label: 'Late December', when: [12, 23] },
  jan: { label: 'Mid January', when: [1, 15] },
  feb: { label: 'Mid February', when: [2, 13] },
  mar: { label: 'Mid March', when: [3, 13] }
};
export const monthOf = store => (Object.hasOwn(MONTHS, store.month ?? '') ? store.month : 'jan');
