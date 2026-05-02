import * as THREE from 'three';

class SoundService {
  private context: AudioContext | null = null;

  private init() {
    if (!this.context) {
      this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    this.init();
    if (!this.context) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.context.currentTime);

    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.context.destination);

    osc.start();
    osc.stop(this.context.currentTime + duration);
  }

  playScanStart() {
    this.playTone(880, 'sine', 0.1, 0.05);
    setTimeout(() => this.playTone(1760, 'sine', 0.1, 0.05), 50);
  }

  playScanStop() {
    this.playTone(1760, 'sine', 0.1, 0.05);
    setTimeout(() => this.playTone(880, 'sine', 0.1, 0.05), 50);
  }

  playCapture() {
    this.playTone(440, 'square', 0.05, 0.1);
    setTimeout(() => this.playTone(660, 'square', 0.05, 0.08), 50);
    setTimeout(() => this.playTone(880, 'square', 0.2, 0.05), 100);
  }

  playSplit() {
    this.playTone(800, 'sawtooth', 0.1, 0.1);
    setTimeout(() => this.playTone(400, 'sawtooth', 0.1, 0.1), 50);
    setTimeout(() => this.playTone(1200, 'sawtooth', 0.1, 0.1), 100);
  }

  playFootstep() {
    this.playTone(60 + Math.random() * 20, 'triangle', 0.1, 0.02);
  }

  playTransition() {
    this.playTone(220, 'sine', 0.5, 0.1);
    setTimeout(() => this.playTone(440, 'sine', 0.5, 0.1), 200);
  }

  playLevelWin() {
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.5, 0.05), i * 100);
    });
  }
  
  private playNoise(duration: number, volume: number = 0.1, filterFreq: number = 1000, filterType: BiquadFilterType = 'lowpass') {
    this.init();
    if (!this.context) return;

    const bufferSize = this.context.sampleRate * duration;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.context.createBufferSource();
    noise.buffer = buffer;

    const filter = this.context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, this.context.currentTime);
    
    if (filterType === 'lowpass') {
      filter.frequency.exponentialRampToValueAtTime(100, this.context.currentTime + duration);
    }

    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.linearRampToValueAtTime(volume, this.context.currentTime + 0.01); // Short hold
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);

    noise.start();
    noise.stop(this.context.currentTime + duration);
  }

  playDamage() {
    this.playTone(300, 'sawtooth', 0.1, 0.4);
    this.playNoise(0.2, 0.2, 100);
  }

  playSlash() {
    // Sharp high-frequency "swipe" sound
    this.playNoise(0.1, 0.4, 4000, 'highpass');
    // Low-end "whoosh"
    this.playTone(150, 'sine', 0.15, 0.3);
  }

  playFire() {
    // 1. Initial "Crack" - Sharp high-frequency pressure wave (Highpass)
    this.playNoise(0.06, 0.5, 3000, 'highpass');
    
    // 2. Solid "Thump" - Pitch-dropping sine wave for ballistic punch
    this.init();
    if (this.context) {
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      
      osc.type = 'sine';
      // Fast pitch drop from 200Hz to 40Hz
      osc.frequency.setValueAtTime(220, this.context.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, this.context.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.6, this.context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + 0.12);
      
      osc.connect(gain);
      gain.connect(this.context.destination);
      
      osc.start();
      osc.stop(this.context.currentTime + 0.12);
    }

    // 3. Metallic/Mechanical Action - Mechanical cycle sound
    this.playTone(1500, 'triangle', 0.03, 0.15);
    setTimeout(() => {
      this.playTone(800, 'sine', 0.02, 0.1);
    }, 40);

    // 4. Environmental "Echo" - Short decaying low-frequency tail
    this.playNoise(0.4, 0.1, 400, 'lowpass');
  }
}

export const soundManager = new SoundService();
