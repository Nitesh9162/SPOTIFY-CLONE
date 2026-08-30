const fs = require('fs');
const path = require('path');

const publicSongsDir = path.join(__dirname, 'public', 'songs');
if (!fs.existsSync(publicSongsDir)) {
  fs.mkdirSync(publicSongsDir, { recursive: true });
}

function createWavFile(filepath, durationSeconds, melodyNotes) {
  const sampleRate = 44100;
  const numChannels = 1;
  const bitsPerSample = 16;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);  // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);

  // data header
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Upbeat party rhythm synthesis for Honey Singh tracks
  let offset = 44;
  const noteDuration = 0.25; // fast energetic beat
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t / noteDuration) % melodyNotes.length;
    const freq = melodyNotes[noteIdx];
    
    // Beat kick effect every 0.5s
    const beatTime = t % 0.5;
    const kick = beatTime < 0.08 ? Math.sin(2 * Math.PI * 60 * (1 - beatTime * 10)) * 0.4 : 0;

    // Melody synth tone
    let synth = 0;
    if (freq > 0) {
      synth = Math.sin(2 * Math.PI * freq * t) * 0.5 + Math.sin(4 * Math.PI * freq * t) * 0.25;
    }
    
    const sampleVal = (synth * 0.6 + kick * 0.4);
    const intSample = Math.floor(sampleVal * 32767);
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, intSample)), offset);
    offset += 2;
  }

  fs.writeFileSync(filepath, buffer);
  console.log(`Generated Honey Singh track: ${filepath}`);
}

const tracks = [
  { file: 'blue_eyes.wav', duration: 15, notes: [440, 493.88, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88] },
  { file: 'desi_kalakaar.wav', duration: 14, notes: [329.63, 392.00, 440.00, 523.25, 440.00, 392.00, 329.63, 293.66] },
  { file: 'love_dose.wav', duration: 16, notes: [523.25, 587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 440.00] },
  { file: 'dope_shope.wav', duration: 13, notes: [293.66, 329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 261.63] },
  { file: 'brown_rang.wav', duration: 15, notes: [392.00, 440.00, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00] }
];

tracks.forEach(tr => createWavFile(path.join(publicSongsDir, tr.file), tr.duration, tr.notes));
