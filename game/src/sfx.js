// Synthesized sound for LUMENFALL: every blip is built with WebAudio
// oscillators and filtered noise, no audio files. The context only starts
// on the first gesture (browsers block sound before that) and everything
// is guarded, so a headless run or a muted tab never throws.
export function makeAudio() {
  let ac = null;
  let bus = null;
  let silent = false;
  let beatClock = 0;
  let beatIndex = 0;
  let feverOn = false;

  // A Dorian-flavoured bass walk with a sparkle on top, one note per
  // eighth at 120 BPM.
  const BASS_LINE = [55, 0, 65.41, 55, 49, 0, 58.27, 49, 55, 0, 65.41, 73.42, 82.41, 0, 65.41, 58.27];
  const TWINKLE = [1046.5, 1318.5, 1568, 1318.5];

  function open() {
    if (ac) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      bus = ac.createGain();
      bus.gain.value = 0.45;
      bus.connect(ac.destination);
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, dur, type, vol, slideTo, when = 0) {
    if (silent || !open()) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  function hiss(dur, vol, cutoff) {
    if (silent || !open()) return;
    try {
      const t0 = ac.currentTime;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = ac.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(t0);
    } catch {
      // See blip(): sound never breaks the game.
    }
  }

  function arpeggio(notes, noteDur, type, vol, gap) {
    notes.forEach((f, i) => blip(f, noteDur, type, vol, undefined, i * gap));
  }

  return {
    unlock() {
      if (open() && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      silent = !silent;
      return silent;
    },
    get isMuted() {
      return silent;
    },
    setFever(on) {
      feverOn = on;
    },
    // The catch blip climbs a scale with the combo: better play sounds brighter.
    star(streak) {
      const base = 523.25 * Math.pow(2, Math.min(streak, 8) / 12);
      blip(base, 0.12, 'sine', 0.22);
      blip(base * 1.5, 0.1, 'sine', 0.12, undefined, 0.03);
      if (feverOn) blip(base * 2, 0.08, 'sine', 0.08, undefined, 0.06);
    },
    comet() {
      blip(784, 0.1, 'triangle', 0.25);
      blip(1174.66, 0.14, 'triangle', 0.22, undefined, 0.07);
      blip(1567.98, 0.22, 'sine', 0.18, undefined, 0.14);
    },
    graze() {
      blip(1200, 0.07, 'sine', 0.14, 1800);
    },
    crash() {
      blip(160, 0.35, 'sawtooth', 0.3, 42);
      hiss(0.3, 0.35, 900);
    },
    smash() {
      blip(220, 0.16, 'square', 0.2, 880);
      hiss(0.18, 0.25, 2400);
    },
    dash() {
      hiss(0.22, 0.2, 3200);
      blip(330, 0.18, 'sine', 0.12, 660);
    },
    life() {
      blip(659.25, 0.12, 'sine', 0.22);
      blip(987.77, 0.22, 'sine', 0.22, undefined, 0.09);
    },
    guard() {
      blip(440, 0.14, 'triangle', 0.2);
      blip(554.37, 0.2, 'triangle', 0.18, undefined, 0.08);
    },
    fever() {
      arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.16, 'triangle', 0.2, 0.06);
    },
    clear() {
      arpeggio([523.25, 659.25, 783.99, 1046.5], 0.18, 'triangle', 0.22, 0.09);
    },
    over() {
      arpeggio([392, 311.13, 233.08, 155.56], 0.32, 'triangle', 0.22, 0.16);
    },
    tap() {
      blip(880, 0.06, 'sine', 0.15);
    },
    // Called every frame while playing: steps the bass line on its own clock.
    music(dt, playing) {
      if (silent || !playing || !open()) return;
      beatClock += dt;
      const beatDur = 60 / 120 / 2;
      while (beatClock >= beatDur) {
        beatClock -= beatDur;
        const note = BASS_LINE[beatIndex % BASS_LINE.length];
        beatIndex += 1;
        if (note > 0) blip(note, beatDur * 0.92, 'triangle', 0.07);
        if (feverOn && beatIndex % 4 === 0) {
          blip(TWINKLE[(beatIndex / 4) % TWINKLE.length | 0], 0.06, 'sine', 0.04);
        } else if (beatIndex % 8 === 4) {
          blip(1760, 0.05, 'sine', 0.03);
        }
      }
    },
  };
}
