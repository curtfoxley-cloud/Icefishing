// A school that will not sit still. It is thick under you when you get to one of its
// spots. After a while it moves off and the flasher goes quiet. Go to another of its
// spots and you are on them again, or wait it out and they swing back around.
const THICK = 2, THIN = 0.4;

export class Roam {
  constructor(plan, rng) { this.plan = plan; this.rng = rng; this.at = null; this.empty = null; this.left = 0; }
  settle(spot) { this.at = spot; this.empty = null; this.left = this.rng.range(300, 460); }
  // You have moved. New water has the school. Water it just left does not.
  arrive(spot) { if (this.plan.spots.includes(spot) && spot !== this.empty && spot !== this.at) this.settle(spot); }
  // Seconds spent fishing. Says 'gone' or 'back' when that changes.
  update(dt, spot) {
    if (spot !== this.at && spot !== this.empty || (this.left -= dt) > 0) return null;
    if (spot === this.empty) { this.settle(spot); return 'back'; }
    this.empty = spot; this.at = null; this.left = this.rng.range(300, 420); return 'gone';
  }
  // How crowded the water is, by species. For FishSim
  crowd(spot) { return this.plan.spots.includes(spot) ? { [this.plan.fish]: spot === this.at ? THICK : THIN } : null; }
}
