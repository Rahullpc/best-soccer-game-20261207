// All sound is synthesised with WebAudio — no audio files, no network.
// Kick thump, referee whistle, crowd cheer swell and a goal horn.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function noiseBuffer(seconds) {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function thump(freq, dur, vol) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.4), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function burst(dur, vol, filterFreq) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start();
    src.stop(ctx.currentTime + dur);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    kick(power = 1) {
      if (!ensure() || muted) return;
      thump(150, 0.12, 0.5 * power);
      burst(0.06, 0.25 * power, 900);
    },
    pass() {
      if (!ensure() || muted) return;
      thump(190, 0.08, 0.28);
    },
    whistle(long = false) {
      if (!ensure() || muted) return;
      const blows = long ? [0, 0.35, 0.7] : [0];
      for (const at of blows) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = 2350;
        const t = ctx.currentTime + at;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
        gain.gain.setValueAtTime(0.16, t + 0.22);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(gain).connect(master);
        osc.start(t);
        osc.stop(t + 0.32);
      }
    },
    cheer(big = false) {
      if (!ensure() || muted) return;
      burst(big ? 2.6 : 1.2, big ? 0.5 : 0.28, 700);
      if (big) {
        thump(90, 0.5, 0.4);
        thump(140, 0.4, 0.3);
      }
    },
    horn() {
      if (!ensure() || muted) return;
      for (const freq of [220, 277, 330]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
        osc.connect(gain).connect(master);
        osc.start();
        osc.stop(ctx.currentTime + 0.95);
      }
    },
  };
}
