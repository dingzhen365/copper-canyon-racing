export class EngineAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }
  unlock() {
    if (!this.context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      this.context = new Audio();
      this.engine = this.context.createOscillator();
      this.gain = this.context.createGain();
      this.engine.type = 'sawtooth';
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 450;
      this.engine.connect(filter).connect(this.gain).connect(this.context.destination);
      this.gain.gain.value = 0;
      this.engine.start();
    }
    this.context.resume();
  }
  update(world) {
    if (!this.context) return;
    const time = this.context.currentTime;
    const speed = world.cars[0].speed;
    this.engine.frequency.setTargetAtTime(40 + speed * 0.57, time, 0.09);
    this.gain.gain.setTargetAtTime(this.muted || world.paused || world.mode !== 'racing' ? 0 : 0.025, time, 0.1);
  }
}
