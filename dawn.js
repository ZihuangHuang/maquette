/* dawn.js: the light of a house on a phone. */
const Dawn = (() => {
  class Light {
    constructor(stage) { this.s = stage; this.jobs = []; this.ready = false; }
    get progress() { return 1; }
    *load() { this.ready = true; }
    start() { setTimeout(() => this.onshow?.(), 30); setTimeout(() => this.onshow?.(), 90); }
    step() { return false; } free() { this.ready = false; } repaint() { return false; } async learn() { } glimpse() { return null; }
  }
  return { Light };
})();
