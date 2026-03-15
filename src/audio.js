/**
 * Audio Extension Module
 * Generates sound effects from pi-walking paths using Web Audio API
 */

/**
 * Default audio configuration
 */
export const DEFAULT_AUDIO_CONFIG = {
  baseFrequency: 220, // A3 note (Hz)
  frequencyRange: 880, // Hz
  noteDuration: 0.15, // seconds
  sampleRate: 44100,
  waveform: 'sine', // sine, square, triangle, sawtooth
  volume: 0.3,
  tempo: 120, // BPM
};

/**
 * Map digits 0-9 to musical notes (C major scale)
 * Each digit maps to a specific note in the scale
 */
export const DIGIT_TO_NOTE = {
  0: { note: 'C', octave: 4, frequency: 261.63 },
  1: { note: 'D', octave: 4, frequency: 293.66 },
  2: { note: 'E', octave: 4, frequency: 329.63 },
  3: { note: 'F', octave: 4, frequency: 349.23 },
  4: { note: 'G', octave: 4, frequency: 392.00 },
  5: { note: 'A', octave: 4, frequency: 440.00 },
  6: { note: 'B', octave: 4, frequency: 493.88 },
  7: { note: 'C', octave: 5, frequency: 523.25 },
  8: { note: 'D', octave: 5, frequency: 587.33 },
  9: { note: 'E', octave: 5, frequency: 659.25 },
};

/**
 * Calculate frequency for a digit based on configuration
 * @param {number} digit - Digit 0-9
 * @param {Object} config - Audio configuration
 * @returns {number} Frequency in Hz
 */
export function calculateFrequency(digit, config = {}) {
  const mergedConfig = { ...DEFAULT_AUDIO_CONFIG, ...config };
  const { baseFrequency, frequencyRange } = mergedConfig;

  // Map digit 0-9 to frequency using linear interpolation
  const normalizedDigit = digit / 9;
  return baseFrequency + normalizedDigit * frequencyRange;
}

/**
 * Get note name for a digit
 * @param {number} digit - Digit 0-9
 * @returns {string} Note name (e.g., "C4", "A5")
 */
export function getNoteName(digit) {
  if (digit < 0 || digit > 9) {
    return 'INVALID';
  }
  return DIGIT_TO_NOTE[digit].note + DIGIT_TO_NOTE[digit].octave;
}

/**
 * Generate audio buffer for a single digit sound
 * @param {AudioContext} audioContext - Web Audio API context
 * @param {number} digit - Digit 0-9
 * @param {Object} config - Audio configuration
 * @returns {AudioBuffer} Generated audio buffer
 */
export function generateDigitSound(audioContext, digit, config = {}) {
  const mergedConfig = { ...DEFAULT_AUDIO_CONFIG, ...config };
  const {
    baseFrequency,
    frequencyRange,
    noteDuration,
    sampleRate,
    waveform,
    volume,
  } = mergedConfig;

  const frequency = calculateFrequency(digit, mergedConfig);

  // Create oscillator
  const oscillator = audioContext.createOscillator();
  oscillator.type = waveform;
  oscillator.frequency.value = frequency;

  // Create gain node for envelope
  const gainNode = audioContext.createGain();
  gainNode.gain.value = 0;

  // Create audio buffer
  const buffer = audioContext.createBuffer(
    1,
    sampleRate * noteDuration,
    sampleRate
  );

  const channel = buffer.getChannelData(0);

  // Generate envelope (ADSR-like)
  const attackTime = 0.01;
  const releaseTime = noteDuration * 0.3;
  const peakTime = noteDuration - releaseTime;

  for (let i = 0; i < channel.length; i++) {
    const t = i / sampleRate;
    const value = Math.sin(2 * Math.PI * frequency * t);

    // Apply ADSR envelope
    let envelope = 0;
    if (t < attackTime) {
      envelope = (value / attackTime) * t;
    } else if (t < peakTime) {
      envelope = value;
    } else {
      const releaseProgress = (t - peakTime) / releaseTime;
      envelope = value * (1 - releaseProgress);
    }

    channel[i] = envelope * volume;
  }

  // Configure nodes
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  // Play sound
  oscillator.start();
  gainNode.gain.setValueAtTime(0, audioContext.currentTime);
  gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + attackTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + noteDuration);

  oscillator.stop(audioContext.currentTime + noteDuration);

  // Return buffer for later use
  return buffer;
}

/**
 * Generate audio buffer for a complete path
 * @param {Array} path - Path array [{x, y, angle, digit}, ...]
 * @param {Object} config - Audio configuration
 * @returns {Object} { audioBuffer, audioData } where audioData is raw PCM data
 */
export function generatePathAudio(path, config = {}) {
  const mergedConfig = { ...DEFAULT_AUDIO_CONFIG, ...config };
  const {
    noteDuration,
    sampleRate,
    volume,
    waveform,
  } = mergedConfig;

  // Create offline audio context
  const offlineContext = new OfflineAudioContext(
    1,
    Math.ceil(sampleRate * noteDuration * path.length),
    sampleRate
  );

  // Audio buffers storage (not currently used, reserved for future)
  /* eslint-disable no-unused-vars */
  const audioBuffers = [];
  /* eslint-enable no-unused-vars */
  const audioData = {
    samples: [],
    digits: [],
    timestamps: [],
    frequency: [],
    note: [],
  };

  // Generate sounds for each step
  let currentSample = 0;

  for (let i = 0; i < path.length; i++) {
    const step = path[i];
    const digit = step.digit;

    if (digit !== undefined) {
      const frequency = calculateFrequency(digit, mergedConfig);
      const noteName = getNoteName(digit);

      // Generate oscillator samples
      const samplesPerNote = Math.ceil(sampleRate * noteDuration);
      const phaseIncrement = (2 * Math.PI * frequency) / sampleRate;

      for (let j = 0; j < samplesPerNote; j++) {
        const t = j / sampleRate;

        // ADSR envelope
        let envelope = 1;
        const attackTime = 0.01;
        const releaseTime = noteDuration * 0.3;

        if (t < attackTime) {
          envelope = t / attackTime;
        } else if (t >= noteDuration - releaseTime) {
          const releaseProgress = (t - (noteDuration - releaseTime)) / releaseTime;
          envelope = 1 - releaseProgress;
        }

        // Waveform generation
        let sample = 0;
        switch (waveform) {
          case 'square':
            sample = Math.sign(Math.sin(phaseIncrement * j));
            break;
          case 'sawtooth':
            sample = 2 * ((j * frequency / sampleRate) % 1) - 1;
            break;
          case 'triangle':
            sample = 2 * Math.abs(2 * ((j * frequency / sampleRate) % 1) - 1) - 1;
            break;
          case 'sine':
          default:
            sample = Math.sin(phaseIncrement * j);
            break;
        }

        audioData.samples.push(sample * envelope * volume);
      }

      audioData.digits.push(digit);
      audioData.timestamps.push(currentSample / sampleRate);
      audioData.frequency.push(frequency);
      audioData.note.push(noteName);

      currentSample += Math.ceil(sampleRate * noteDuration);
    }
  }

  // Create audio buffer
  const totalSamples = audioData.samples.length;
  const audioBuffer = offlineContext.createBuffer(
    1,
    totalSamples,
    sampleRate
  );

  audioBuffer.getChannelData(0).set(audioData.samples);

  // Create offline context audio graph
  const oscillator = offlineContext.createOscillator();
  oscillator.type = waveform;

  const gainNode = offlineContext.createGain();
  gainNode.gain.value = volume;

  // Create sample-and-hold for each digit
  const sampleHoldNode = offlineContext.createScriptProcessor(2048, 1, 1);
  let currentDigitIndex = 0;
  let currentSampleHoldValue = 0;

  sampleHoldNode.onaudioprocess = (e) => {
    const output = e.outputBuffer.getChannelData(0);
    for (let i = 0; i < output.length; i++) {
      if (currentDigitIndex < path.length &&
          audioData.timestamps[currentDigitIndex] <= (currentSample / sampleRate)) {
        currentSampleHoldValue = calculateFrequency(path[currentDigitIndex]?.digit || 0, mergedConfig);
        currentDigitIndex++;
      }
      oscillator.frequency.setValueAtTime(currentSampleHoldValue, offlineContext.currentTime);
      output[i] = currentSampleHoldValue;
    }
    currentSample += output.length;
  };

  oscillator.connect(sampleHoldNode);
  sampleHoldNode.connect(gainNode);
  gainNode.connect(offlineContext.destination);

  oscillator.start();
  oscillator.stop(offlineContext.duration);

  return {
    audioBuffer,
    audioData,
    duration: totalSamples / sampleRate,
  };
}

/**
 * Convert audio samples to WAV format
 * @param {Array} samples - Audio samples array
 * @param {number} sampleRate - Sample rate in Hz
 * @returns {Blob} WAV file blob
 */
export function samplesToWav(samples, sampleRate = 44100) {
  // Normalize samples to 16-bit range
  const int16Samples = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    // Clamp to [-1, 1] range
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    int16Samples[i] = clamped < 0 ? clamped * 32768 : clamped * 32767;
  }

  // WAV header constants
  const numChannels = 1;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = int16Samples.length * bytesPerSample;

  // Create buffer
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // Write WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true);  // Audio format (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bytesPerSample * 8, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Write audio data
  const offset = 44;
  for (let i = 0; i < int16Samples.length; i++) {
    view.setInt16(offset + i * 2, int16Samples[i], true);
  }

  return new Blob([view], { type: 'audio/wav' });
}

/**
 * Write string to DataView at offset
 * @param {DataView} view - DataView to write to
 * @param {number} offset - Byte offset
 * @param {string} string - String to write
 */
function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Generate audio from path and trigger download
 * @param {Array} path - Path array
 * @param {string} filename - Output filename (without extension)
 * @param {Object} config - Audio configuration
 */
export function exportPathToAudio(path, filename = 'pi-walking-audio', config = {}) {
  if (!path || path.length < 2) {
    console.warn('Cannot generate audio: path too short');
    return;
  }

  const { audioData, audioBuffer } = generatePathAudio(path, config);

  // Export as WAV
  const wavBlob = samplesToWav(audioData.samples, config.sampleRate || DEFAULT_AUDIO_CONFIG.sampleRate);
  const url = URL.createObjectURL(wavBlob);

  const link = document.createElement('a');
  link.download = `${filename}.wav`;
  link.href = url;
  link.click();

  URL.revokeObjectURL(url);

  // Also export metadata
  const metadata = {
    pathLength: path.length,
    duration: audioData.timestamps.length * (config.noteDuration || DEFAULT_AUDIO_CONFIG.noteDuration),
    sampleRate: config.sampleRate || DEFAULT_AUDIO_CONFIG.sampleRate,
    waveform: config.waveform || DEFAULT_AUDIO_CONFIG.waveform,
    baseFrequency: config.baseFrequency || DEFAULT_AUDIO_CONFIG.baseFrequency,
    digits: audioData.digits,
    frequencies: audioData.frequency,
    notes: audioData.note,
  };

  const metadataBlob = new Blob([JSON.stringify(metadata, null, 2)], {
    type: 'application/json',
  });
  const metadataUrl = URL.createObjectURL(metadataBlob);

  const metadataLink = document.createElement('a');
  metadataLink.download = `${filename}-metadata.json`;
  metadataLink.href = metadataUrl;
  metadataLink.click();

  URL.revokeObjectURL(metadataUrl);
}

/**
 * Audio player class for playing path audio
 */
export class AudioPlayer {
  /**
   * @param {Object} config - Audio configuration
   */
  constructor(config = {}) {
    this.config = { ...DEFAULT_AUDIO_CONFIG, ...config };
    this.audioContext = null;
    this.isPlaying = false;
    this.currentPath = null;
    this.noteIndex = 0;
    this.playbackInterval = null;
    this.gainNode = null;
  }

  /**
   * Initialize audio context
   */
  init() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  /**
   * Resume audio context if suspended
   */
  async resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Set audio configuration
   * @param {Object} config - Audio configuration
   */
  setConfig(config) {
    this.config = { ...this.config, ...config };
  }

  /**
   * Load a path for playback
   * @param {Array} path - Path array to play
   */
  loadPath(path) {
    this.currentPath = path;
    this.noteIndex = 0;
  }

  /**
   * Play the current path
   */
  play() {
    if (!this.currentPath || this.currentPath.length < 2) {
      console.warn('Cannot play: no path loaded');
      return;
    }

    if (!this.audioContext) {
      this.init();
    }

    this.resume();
    this.isPlaying = true;
    this.noteIndex = 0;

    // Schedule notes
    this.scheduleNotes();
  }

  /**
   * Schedule notes for playback
   */
  scheduleNotes() {
    if (!this.isPlaying) {
      return;
    }

    const noteDuration = this.config.noteDuration;
    const tempoMultiplier = 60 / this.config.tempo;

    const scheduleNextNote = () => {
      if (!this.isPlaying || this.noteIndex >= this.currentPath.length) {
        this.stop();
        return;
      }

      const step = this.currentPath[this.noteIndex];
      const digit = step?.digit ?? 0;
      const frequency = calculateFrequency(digit, this.config);

      this.playSingleNote(frequency);

      this.noteIndex++;

      // Schedule next note
      const nextTime = (noteDuration * tempoMultiplier) * 1000;
      this.playbackInterval = setTimeout(scheduleNextNote, nextTime);
    };

    scheduleNextNote();
  }

  /**
   * Play a single note
   * @param {number} frequency - Note frequency in Hz
   */
  playSingleNote(frequency) {
    if (!this.audioContext) {
      return;
    }

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.type = this.config.waveform;
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);

    // ADSR envelope
    const attackTime = 0.01;
    const peakVolume = this.config.volume;

    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(peakVolume, this.audioContext.currentTime + attackTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + this.config.noteDuration);

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + this.config.noteDuration);
  }

  /**
   * Pause playback
   */
  pause() {
    this.isPlaying = false;
    if (this.playbackInterval) {
      clearTimeout(this.playbackInterval);
      this.playbackInterval = null;
    }
  }

  /**
   * Resume playback
   */
  resumePlayback() {
    if (!this.isPlaying && this.currentPath) {
      this.isPlaying = true;
      this.scheduleNotes();
    }
  }

  /**
   * Stop playback
   */
  stop() {
    this.isPlaying = false;
    if (this.playbackInterval) {
      clearTimeout(this.playbackInterval);
      this.playbackInterval = null;
    }
    this.noteIndex = 0;
  }

  /**
   * Reset player state
   */
  reset() {
    this.stop();
    this.currentPath = null;
    this.noteIndex = 0;

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  /**
   * Get current playback progress
   * @returns {Object} { index, total, progress }
   */
  getProgress() {
    if (!this.currentPath) {
      return { index: 0, total: 0, progress: 0 };
    }
    return {
      index: this.noteIndex,
      total: this.currentPath.length,
      progress: this.noteIndex / this.currentPath.length,
    };
  }
}

/**
 * Analyze audio characteristics of a path
 * @param {Array} path - Path array
 * @param {Object} config - Audio configuration
 * @returns {Object} Audio analysis results
 */
export function analyzePathAudio(path, config = {}) {
  if (!path || path.length < 2) {
    return { error: 'Path too short' };
  }

  const mergedConfig = { ...DEFAULT_AUDIO_CONFIG, ...config };
  const digits = path.map(p => p.digit).filter(d => d !== undefined);
  const frequencies = digits.map(d => calculateFrequency(d, mergedConfig));

  // Calculate statistics
  const uniqueDigits = new Set(digits);
  /* eslint-disable no-unused-vars */
  const uniqueFrequencies = new Set(frequencies);
  /* eslint-enable no-unused-vars */

  const minFreq = Math.min(...frequencies);
  const maxFreq = Math.max(...frequencies);
  const avgFreq = frequencies.reduce((a, b) => a + b, 0) / frequencies.length;

  // Calculate musical key (simple approach - find most common intervals)
  const intervals = [];
  for (let i = 1; i < frequencies.length; i++) {
    intervals.push(frequencies[i] - frequencies[i - 1]);
  }
  const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;

  // Determine scale type
  let scaleType = 'chromatic';
  if (uniqueDigits.size <= 7) {
    scaleType = 'pentatonic';
  } else if (uniqueDigits.size <= 9) {
    scaleType = 'heptatonic';
  }

  return {
    totalNotes: digits.length,
    uniqueNotes: uniqueDigits.size,
    frequencyRange: {
      min: minFreq,
      max: maxFreq,
      span: maxFreq - minFreq,
    },
    averageFrequency: avgFreq,
    averageInterval: avgInterval,
    scaleType: scaleType,
    digitDistribution: digits.reduce((acc, d) => {
      acc[d] = (acc[d] || 0) + 1;
      return acc;
    }, {}),
    noteNames: digits.map(d => getNoteName(d)),
  };
}

/**
 * Generate chord from multiple paths
 * @param {Array} paths - Array of path arrays
 * @param {Object} config - Audio configuration
 * @returns {Object} Chord data
 */
export function generateChordFromPaths(paths, config = {}) {
  if (!paths || paths.length === 0) {
    return { error: 'No paths provided' };
  }

  // Get frequencies for each path at current step
  const frequencies = paths.map(path => {
    if (!path || path.length === 0) {
      return 0;
    }
    const lastStep = path[path.length - 1];
    return calculateFrequency(lastStep?.digit || 0, config);
  });

  // Calculate average frequency for harmony
  const avgFreq = frequencies.filter(f => f > 0).reduce((a, b) => a + b, 0) / frequencies.length;

  return {
    frequencies,
    avgFrequency: avgFreq,
    pathCount: paths.length,
  };
}
