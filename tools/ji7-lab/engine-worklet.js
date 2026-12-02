import { Monzo, ExactPhase, Rational, renderSine } from './exact-core.js';

class ExactJIRenderer extends AudioWorkletProcessor {
  constructor() {
    super();
    this.voices = [];
    this.clock = 0n;
    this.gain = 0.08;
    this.reportCountdown = 0;
    this.port.onmessage = ({ data }) => {
      if (data.type === 'config') {
        this.gain = Number(data.gain);
        const base = new Rational(BigInt(data.baseNum), BigInt(data.baseDen));
        this.voices = data.voices.filter(v => v.enabled).map(v => {
          const ratio = Monzo.from(v.monzo.map(BigInt)).ratio();
          const phase = ExactPhase.fromFrequencyRatio(base.num, base.den, ratio, BigInt(sampleRate));
          return { id: v.id, phase };
        });
      } else if (data.type === 'gain') this.gain = Number(data.value);
    };
  }
  process(_inputs, outputs) {
    const channels = outputs[0];
    const mono = channels[0];
    const scale = this.voices.length ? this.gain / Math.sqrt(this.voices.length) : 0;
    for (let i = 0; i < mono.length; i++) {
      let sum = 0;
      for (const voice of this.voices) {
        sum += renderSine(voice.phase.symbol());
        voice.phase.advance();
      }
      mono[i] = Math.max(-1, Math.min(1, sum * scale));
      this.clock++;
    }
    for (let c = 1; c < channels.length; c++) channels[c].set(mono);
    this.reportCountdown -= mono.length;
    if (this.reportCountdown <= 0) {
      this.reportCountdown = 2048;
      this.port.postMessage({
        type: 'state', clock: this.clock.toString(),
        voices: this.voices.map(v => ({ id: v.id, order: v.phase.order.toString(), exponent: v.phase.exponent.toString() }))
      });
    }
    return true;
  }
}
registerProcessor('exact-ji-renderer', ExactJIRenderer);
