/**
 * Lightweight Web Audio API Lo-Fi & Study Ambient Synth Engine
 * Ensures built-in Chill / Study stations play smoothly without external audio dependencies.
 */
class LofiAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.timer = null;
    this.isPlaying = false;
    this.step = 0;
  }

  start(bpm = 72) {
    if (this.isPlaying) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.14;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = true;
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
    ];

    const beatMs = Math.round((60 / Math.max(50, bpm)) * 1000 * 2);
    const playChord = () => {
      if (!this.isPlaying || !this.ctx) return;
      const chord = chords[this.step % chords.length];
      const now = this.ctx.currentTime;

      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.18 / chord.length, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + beatMs / 1000);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);

        osc.start(now);
        osc.stop(now + beatMs / 1000 + 0.05);
      });

      this.step += 1;
    };

    playChord();
    this.timer = setInterval(playChord, beatMs);
  }

  stop() {
    this.isPlaying = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const lofiAudio = new LofiAudioEngine();
