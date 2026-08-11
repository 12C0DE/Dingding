import { Audio } from 'expo-av';
import { Platform } from 'react-native';

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < len ? bytes[i + 1] : 0;
    const b3 = i + 2 < len ? bytes[i + 2] : 0;

    const c1 = b1 >> 2;
    const c2 = ((b1 & 3) << 4) | (b2 >> 4);
    const c3 = ((b2 & 15) << 2) | (b3 >> 6);
    const c4 = b3 & 63;

    result += BASE64_CHARS[c1] + BASE64_CHARS[c2];
    result += i + 1 < len ? BASE64_CHARS[c3] : '=';
    result += i + 2 < len ? BASE64_CHARS[c4] : '=';
  }
  return result;
}

function generateWavUri(generator: (sampleRate: number, numSamples: number) => Float32Array, durationSec: number): string {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const pcmData = generator(sampleRate, numSamples);

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = (numSamples * numChannels * bitsPerSample) / 8;
  const chunkSize = 36 + dataSize;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, chunkSize, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"

  // FMT subchunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);          // Subchunk1Size
  view.setUint16(20, 1, true);           // AudioFormat (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // DATA subchunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, dataSize, true);

  // Write 16-bit PCM samples
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, pcmData[i]));
    const sample = s < 0 ? s * 0x8000 : s * 0x7fff;
    view.setInt16(offset, sample, true);
    offset += 2;
  }

  const base64 = bytesToBase64(new Uint8Array(buffer));
  return `data:audio/wav;base64,${base64}`;
}

// 1. Boxing Bell Sound (Resonant metallic ring)
const BELL_WAV = generateWavUri((sampleRate, numSamples) => {
  const data = new Float32Array(numSamples);
  const freqs = [650, 1280, 1950, 2620, 3200];
  const weights = [0.5, 0.25, 0.15, 0.07, 0.03];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const decay = Math.exp(-3.5 * t);
    let sample = 0;
    for (let f = 0; f < freqs.length; f++) {
      sample += Math.sin(2 * Math.PI * freqs[f] * t) * weights[f];
    }
    data[i] = sample * decay;
  }
  return data;
}, 1.2);

// 2. 10-Second Warning Woodblock Sound
const WOODBLOCK_WAV = generateWavUri((sampleRate, numSamples) => {
  const data = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const decay = Math.exp(-35 * t);
    const tone = Math.sin(2 * Math.PI * 1150 * t) + 0.5 * Math.sin(2 * Math.PI * 2300 * t);
    data[i] = tone * decay;
  }
  return data;
}, 0.15);

// 3. Low Beep (880Hz)
const BEEP_LOW_WAV = generateWavUri((sampleRate, numSamples) => {
  const data = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const decay = Math.exp(-8 * t);
    data[i] = Math.sin(2 * Math.PI * 880 * t) * decay;
  }
  return data;
}, 0.2);

// 4. High Beep (1760Hz - GO!)
const BEEP_HIGH_WAV = generateWavUri((sampleRate, numSamples) => {
  const data = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const decay = Math.exp(-6 * t);
    data[i] = Math.sin(2 * Math.PI * 1760 * t) * decay;
  }
  return data;
}, 0.35);

class SoundService {
  private isInitialized = false;

  async init() {
    if (this.isInitialized) return;
    try {
      if (Platform.OS !== 'web') {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          shouldDuckAndroid: true,
        });
      }
      this.isInitialized = true;
    } catch (err) {
      console.warn('Audio init warning:', err);
    }
  }

  private async playWav(uri: string) {
    try {
      await this.init();
      if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).Audio) {
        const audio = new (window as any).Audio(uri);
        audio.play().catch(() => {});
      } else {
        const { sound } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true, volume: 1.0 }
        );
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) {
            sound.unloadAsync().catch(() => {});
          }
        });
      }
    } catch (err) {
      console.warn('Play sound error:', err);
    }
  }

  async playBell() {
    await this.playWav(BELL_WAV);
  }

  async playDoubleBell() {
    await this.playWav(BELL_WAV);
    setTimeout(() => {
      this.playWav(BELL_WAV);
    }, 280);
  }

  async playWarningClack() {
    await this.playWav(WOODBLOCK_WAV);
    setTimeout(() => {
      this.playWav(WOODBLOCK_WAV);
    }, 180);
  }

  async playBeepLow() {
    await this.playWav(BEEP_LOW_WAV);
  }

  async playBeepHigh() {
    await this.playWav(BEEP_HIGH_WAV);
  }
}

export const soundService = new SoundService();
