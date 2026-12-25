// Spots run from the shallowest to the deepest. `ice` is the range of thickness in
// inches; every new hole draws its own. `view` turns the horizon, in radians.
export const LAKES = {
  lotw: {
    name: 'Lake of the Woods',
    spots: [
      { id: 'weeds', name: 'Weed bay', depth: 9, bottom: 'weeds', ground: 'over standing weeds', ice: [24, 34], view: 2.5 },
      { id: 'break', name: 'Sand break', depth: 16, bottom: 'sand', ground: 'on a sand break', ice: [20, 30], view: 1.1 },
      { id: 'reef', name: 'Rock reef', depth: 22, bottom: 'reef', ground: 'beside a rock reef', ice: [16, 24], view: 0 },
      { id: 'mud', name: 'Mud flat', depth: 29, bottom: 'mud', ground: 'over soft mud', ice: [13, 21], view: -1.0 },
      { id: 'deep', name: 'Deep hole', depth: 36, bottom: 'mud', ground: 'in the deepest hole around', ice: [9, 16], view: -2.35 }
    ]
  }
};
