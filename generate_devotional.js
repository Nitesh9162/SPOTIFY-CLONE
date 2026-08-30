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

  // Devotional ambient tone with soft chime/bell reverberation
  let offset = 44;
  const noteDuration = 0.5;
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t / noteDuration) % melodyNotes.length;
    const freq = melodyNotes[noteIdx];
    
    // Soft bell resonance
    const bellTime = t % 1.0;
    const bellEnv = Math.exp(-3 * bellTime);
    const bell = Math.sin(2 * Math.PI * 1046.50 * t) * bellEnv * 0.2; // C6 chime

    // Flute/harmonium warm tone
    let synth = 0;
    if (freq > 0) {
      synth = Math.sin(2 * Math.PI * freq * t) * 0.6 + Math.sin(3 * Math.PI * freq * t) * 0.2;
    }
    
    const sampleVal = (synth * 0.7 + bell * 0.3) * 0.5;
    const intSample = Math.floor(sampleVal * 32767);
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, intSample)), offset);
    offset += 2;
  }

  fs.writeFileSync(filepath, buffer);
  console.log(`Generated Devotional track: ${filepath}`);
}

const tracks = [
  { file: 'hanuman_chalisa.wav', duration: 18, notes: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25] },
  { file: 'bajrang_baan.wav', duration: 16, notes: [392.00, 440.00, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00] },
  { file: 'jai_shree_ram.wav', duration: 15, notes: [440.00, 523.25, 659.25, 587.33, 523.25, 440.00, 392.00, 440.00] },
  { file: 'sankat_mochan.wav', duration: 17, notes: [329.63, 392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00] },
  { file: 'ram_siya_ram.wav', duration: 16, notes: [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 261.63] }
];

tracks.forEach(tr => createWavFile(path.join(publicSongsDir, tr.file), tr.duration, tr.notes));
