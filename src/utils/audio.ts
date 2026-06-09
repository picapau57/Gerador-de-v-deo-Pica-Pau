// Procedural Synth and Sound FX generator for Pica-Pau Video Maker

export interface SfxController {
  stop: () => void;
}

export interface MusicController {
  intervalId: any;
  gainNode: GainNode;
  stop: () => void;
}

// Generates procedural sounds from scratch to avoid copyright or network issues!

export function createProceduralSfx(ac: AudioContext, dest: AudioNode, type: string): SfxController | null {
  if (!type || type === 'off') return null;

  const masterGain = ac.createGain();
  masterGain.gain.setValueAtTime(0.5, ac.currentTime);
  masterGain.connect(dest);

  let sourceNode: AudioScheduledSourceNode | null = null;
  let modifierInterval: any = null;
  let activeNodes: AudioNode[] = [];

  let cleanup = () => {
    if (sourceNode) {
      try { sourceNode.stop(); } catch (e) {}
    }
    if (modifierInterval) {
      clearInterval(modifierInterval);
    }
    activeNodes.forEach(node => {
      try { node.disconnect(); } catch (e) {}
    });
    try { masterGain.disconnect(); } catch (e) {}
  };

  try {
    if (type === 'wind') {
      // Wind synthesis: Pink-ish white noise through lowpass with LFO modulation
      const bufferSize = ac.sampleRate * 2;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Approximate pink filter
        b0 = 0.99 * b0 + 0.0555 * white;
        b1 = 0.96 * b1 + 0.2965 * white;
        b2 = 0.57 * b2 + 1.0527 * white;
        data[i] = (b0 + b1 + b2) * 0.12;
      }

      const noiseSource = ac.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, ac.currentTime);
      filter.Q.setValueAtTime(2.0, ac.currentTime);

      noiseSource.connect(filter);
      filter.connect(masterGain);
      noiseSource.start();
      sourceNode = noiseSource;
      activeNodes = [filter];

      // Procedural wind gusts (modulate cutoff frequency over time)
      modifierInterval = setInterval(() => {
        const targetFreq = 250 + Math.random() * 600;
        filter.frequency.exponentialRampToValueAtTime(targetFreq, ac.currentTime + 1.2);
      }, 1500);

    } else if (type === 'rain') {
      // Rain synthesis: White noise filtered with bandpass filter
      const bufferSize = ac.sampleRate * 2;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.25;
      }

      const noiseSource = ac.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      const bandpass = ac.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(2200, ac.currentTime);
      bandpass.Q.setValueAtTime(0.6, ac.currentTime);

      noiseSource.connect(bandpass);
      bandpass.connect(masterGain);
      noiseSource.start();
      sourceNode = noiseSource;
      activeNodes = [bandpass];

    } else if (type === 'fire') {
      // Fire synthesis: Low-pass whitenoise with irregular explosive crackling spikes
      const bufferSize = ac.sampleRate * 2;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      
      for (let i = 0; i < bufferSize; i++) {
        // Base hiss + sudden fire crackling triggers
        const crackle = Math.random() < 0.0085 ? (Math.random() * 2 - 1) * 0.85 : 0;
        const hiss = (Math.random() * 2 - 1) * 0.12;
        data[i] = hiss + crackle;
      }

      const noiseSource = ac.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      const lowpass = ac.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(1000, ac.currentTime);

      noiseSource.connect(lowpass);
      lowpass.connect(masterGain);
      noiseSource.start();
      sourceNode = noiseSource;
      activeNodes = [lowpass];

    } else if (type === 'water') {
      // Water synthesis: Pink sound with low LFO frequency modulation
      const bufferSize = ac.sampleRate * 3;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < bufferSize; i++) {
        b0 = 0.98 * b0 + 0.1 * (Math.random() * 2 - 1);
        data[i] = b0 * 0.35;
      }

      const noiseSource = ac.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;

      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(500, ac.currentTime);

      const lfo = ac.createOscillator();
      lfo.frequency.setValueAtTime(0.18, ac.currentTime); // very slow swell
      
      const lfoGain = ac.createGain();
      lfoGain.gain.setValueAtTime(0.35, ac.currentTime);

      const vca = ac.createGain();
      vca.gain.setValueAtTime(0.5, ac.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(vca.gain);
      
      noiseSource.connect(filter);
      filter.connect(vca);
      vca.connect(masterGain);

      noiseSource.start();
      lfo.start();
      
      activeNodes = [filter, lfo, lfoGain, vca];
      
      sourceNode = noiseSource;

    } else if (type === 'birds') {
      // Birds synthesis: Multi-layered sine sweeps triggered at irregular gaps
      let activeBird = true;
      activeNodes = [];

      const chirper = () => {
        if (!activeBird) return;

        const osc = ac.createOscillator();
        const oscGain = ac.createGain();
        const fmOsc = ac.createOscillator();
        const fmGain = ac.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1800 + Math.random() * 2000, ac.currentTime);

        fmOsc.frequency.setValueAtTime(12 + Math.random() * 24, ac.currentTime);
        fmGain.gain.setValueAtTime(250 + Math.random() * 300, ac.currentTime);

        const now = ac.currentTime;
        const dur = 0.08 + Math.random() * 0.22;

        oscGain.gain.setValueAtTime(0, now);
        oscGain.gain.linearRampToValueAtTime(0.25, now + 0.02);
        oscGain.gain.linearRampToValueAtTime(0, now + dur);

        fmOsc.connect(fmGain);
        fmGain.connect(osc.frequency);
        
        osc.connect(oscGain);
        oscGain.connect(masterGain);

        osc.start(now);
        fmOsc.start(now);
        osc.stop(now + dur + 0.02);
        fmOsc.stop(now + dur + 0.02);

        // Schedule next bird chirp
        modifierInterval = setTimeout(chirper, 400 + Math.random() * 2200);
      };

      chirper();

      cleanup = () => {
        activeBird = false;
        if (modifierInterval) clearTimeout(modifierInterval);
        try { masterGain.disconnect(); } catch (e) {}
      };

    } else if (type === 'thunder') {
      // Thunder synthesis: Short, highly lowpass-filtered white noise explosions
      let activeThunder = true;

      const triggerThunder = () => {
        if (!activeThunder) return;

        const bufferSize = ac.sampleRate * 4;
        const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
        const data = buffer.getChannelData(0);

        // Exponential decay envelope
        for (let i = 0; i < bufferSize; i++) {
          const factor = Math.exp(-i / (ac.sampleRate * 0.9));
          data[i] = (Math.random() * 2 - 1) * factor * 0.85;
        }

        const source = ac.createBufferSource();
        source.buffer = buffer;

        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(90, ac.currentTime); // Deep seismic rumble

        const gainNode = ac.createGain();
        gainNode.gain.setValueAtTime(1.5, ac.currentTime);

        source.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(masterGain);

        source.start();
        
        // Schedule next thunder
        modifierInterval = setTimeout(triggerThunder, 8000 + Math.random() * 7000);
      };

      triggerThunder();

      cleanup = () => {
        activeThunder = false;
        if (modifierInterval) clearTimeout(modifierInterval);
        try { masterGain.disconnect(); } catch (e) {}
      };
    }
  } catch (err) {
    console.warn("Failed to create procedural sound effect:", err);
  }

  return { stop: cleanup };
}

// Generates procedural music scaling chords and notes in real time
export function startProceduralMusic(ac: AudioContext, dest: AudioNode, type: string): MusicController | null {
  if (!type || type === 'off') return null;

  const musicGain = ac.createGain();
  musicGain.gain.setValueAtTime(0.18, ac.currentTime);
  musicGain.connect(dest);

  // Define harmonic scales matching preset feelings
  const scales: Record<string, number[]> = {
    ambient: [220.00, 277.18, 329.63, 440.00, 554.37], // Pentatonic major (A, C#, E, A, C#)
    epic: [196.00, 246.94, 293.66, 392.00, 493.88, 587.33], // Cinematic G minor/major
    calm: [261.63, 311.13, 349.23, 392.00, 523.25] // Gentle C major/minor pentatonic (C, D#, F, G, C)
  };

  const currentScale = scales[type] || scales.ambient;
  const isEpic = type === 'epic';

  const scheduleNote = () => {
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const delay = ac.createDelay();
      const delayGain = ac.createGain();

      // Configure oscillator type
      osc.type = isEpic ? 'sawtooth' : 'sine';
      
      const pitch = currentScale[Math.floor(Math.random() * currentScale.length)];
      // Introduce gentle octaves randomly
      const octaveMultiplier = Math.random() < 0.2 ? 2.0 : 1.0;
      osc.frequency.setValueAtTime(pitch * octaveMultiplier, ac.currentTime);

      delay.delayTime.setValueAtTime(0.4, ac.currentTime);
      delayGain.gain.setValueAtTime(0.3, ac.currentTime);

      const now = ac.currentTime;
      const attack = isEpic ? 0.25 : 0.6;
      const release = isEpic ? 1.5 : 2.5;

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.001, now + attack + release);

      // Lowpass to make the synth warm and elegant
      const synthFilter = ac.createBiquadFilter();
      synthFilter.type = 'lowpass';
      synthFilter.frequency.setValueAtTime(isEpic ? 1200 : 700, ac.currentTime);

      osc.connect(synthFilter);
      synthFilter.connect(gain);
      
      // Delay feedback loop
      gain.connect(delay);
      delay.connect(delayGain);
      delayGain.connect(delay);
      
      gain.connect(musicGain);
      delayGain.connect(musicGain);

      osc.start(now);
      osc.stop(now + attack + release + 0.1);
    } catch (e) {
      console.warn("Procedural note scheduling failed:", e);
    }
  };

  // Trigger base chords regularly
  const intervalId = setInterval(scheduleNote, isEpic ? 800 : 1100);

  // Trigger first note immediately
  scheduleNote();

  return {
    intervalId,
    gainNode: musicGain,
    stop: () => {
      clearInterval(intervalId);
      try {
        musicGain.disconnect();
      } catch (e) {}
    }
  };
}

// Connects customized EQ and limiters for the output narration
export interface AudioProcessingChain {
  output: GainNode;
  nodes: AudioNode[];
}

export function createVoiceEQChain(
  ac: AudioContext,
  source: AudioNode,
  config: {
    bass: number;
    mid: number;
    treble: number;
    noiseReduction: number;
    compressor: number;
  }
): AudioProcessingChain {
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(110, ac.currentTime); // filter mic thumps
  hp.Q.setValueAtTime(0.7, ac.currentTime);

  const bassFilter = ac.createBiquadFilter();
  bassFilter.type = 'lowshelf';
  bassFilter.frequency.setValueAtTime(250, ac.currentTime);
  bassFilter.gain.setValueAtTime(config.bass, ac.currentTime);

  const midFilter = ac.createBiquadFilter();
  midFilter.type = 'peaking';
  midFilter.frequency.setValueAtTime(2500, ac.currentTime);
  midFilter.Q.setValueAtTime(1.0, ac.currentTime);
  midFilter.gain.setValueAtTime(config.mid, ac.currentTime);

  const trebleFilter = ac.createBiquadFilter();
  trebleFilter.type = 'highshelf';
  trebleFilter.frequency.setValueAtTime(4500, ac.currentTime);
  trebleFilter.gain.setValueAtTime(config.treble, ac.currentTime);

  // Dynamic Compressor to flatten peaks
  const compNode = ac.createDynamicsCompressor();
  const cAmt = config.compressor / 100;
  compNode.threshold.setValueAtTime(-24 - (cAmt * 16), ac.currentTime);
  compNode.knee.setValueAtTime(12, ac.currentTime);
  compNode.ratio.setValueAtTime(1 + cAmt * 10, ac.currentTime);
  compNode.attack.setValueAtTime(0.006, ac.currentTime);
  compNode.release.setValueAtTime(0.12, ac.currentTime);

  // Safe Peak Limiter
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.setValueAtTime(-2.0, ac.currentTime);
  limiter.knee.setValueAtTime(0, ac.currentTime);
  limiter.ratio.setValueAtTime(20, ac.currentTime);
  limiter.attack.setValueAtTime(0.001, ac.currentTime);
  limiter.release.setValueAtTime(0.05, ac.currentTime);

  const outGain = ac.createGain();
  // Adjust output compensation based on noise reduction / compression settings
  outGain.gain.setValueAtTime(1.0 + (config.noiseReduction / 300), ac.currentTime);

  // Create chain
  source.connect(hp);
  hp.connect(bassFilter);
  bassFilter.connect(midFilter);
  midFilter.connect(trebleFilter);
  trebleFilter.connect(compNode);
  compNode.connect(limiter);
  limiter.connect(outGain);

  return {
    output: outGain,
    nodes: [hp, bassFilter, midFilter, trebleFilter, compNode, limiter, outGain]
  };
}
