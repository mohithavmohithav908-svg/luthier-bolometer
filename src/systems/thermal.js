export const TEMPERATURE_STATES = {
  COOL: "COOL",
  NORMAL: "NORMAL",
  HOT: "HOT",
};

/**
 * Manages gradual workshop temperature cycles and gameplay multipliers.
 */
export class ThermalCycle {
  constructor(options = {}) {
    this.baseTemp = options.baseTemp ?? 22.0;
    this.amplitude = options.amplitude ?? 6.0;
    this.cycleDuration = options.cycleDuration ?? 16.0;
    this.coolThreshold = options.coolThreshold ?? 19.5;
    this.hotThreshold = options.hotThreshold ?? 26.0;

    this.elapsed = 0;
    this.temperature = this.baseTemp;
    this.state = this._computeState(this.temperature);
  }

  reset(options = {}) {
    this.baseTemp = options.baseTemp ?? this.baseTemp;
    this.amplitude = options.amplitude ?? this.amplitude;
    this.cycleDuration = options.cycleDuration ?? this.cycleDuration;
    this.coolThreshold = options.coolThreshold ?? this.coolThreshold;
    this.hotThreshold = options.hotThreshold ?? this.hotThreshold;

    this.elapsed = 0;
    this.temperature = this.baseTemp;
    this.state = this._computeState(this.temperature);
  }

  update(dt) {
    this.elapsed += dt;
    const angularFreq = (Math.PI * 2) / Math.max(1, this.cycleDuration);
    this.temperature = this.baseTemp + Math.sin(this.elapsed * angularFreq) * this.amplitude;
    this.state = this._computeState(this.temperature);
  }

  get scanRateMultiplier() {
    if (this.state === TEMPERATURE_STATES.COOL) return 0.8;
    if (this.state === TEMPERATURE_STATES.HOT) return 0.85;
    return 1.0;
  }

  get normalized() {
    const min = this.baseTemp - this.amplitude;
    const max = this.baseTemp + this.amplitude;
    if (max <= min) return 0.5;
    return Math.min(1, Math.max(0, (this.temperature - min) / (max - min)));
  }

  _computeState(temp) {
    if (temp <= this.coolThreshold) return TEMPERATURE_STATES.COOL;
    if (temp >= this.hotThreshold) return TEMPERATURE_STATES.HOT;
    return TEMPERATURE_STATES.NORMAL;
  }
}
