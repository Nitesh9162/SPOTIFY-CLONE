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
  buffer.writeUInt32LE(16, 16); // SubChunk1Size
  buffer.writeUInt16LE(1, 20);  // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);

  // data header
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Generate PCM samples with melody notes
  let offset = 44;
  const noteDurationSeconds = durationSeconds / melodyNotes.length;
  
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIndex = Math.min(Math.floor(t / noteDurationSeconds), melodyNotes.length - 1);
    const freq = melodyNotes[noteIndex];
    
    // Envelope for smoothness (fade in/out per note)
    const timeInNote = t % noteDurationSeconds;
    const attack = 0.05;
    const release = 0.1;
    let env = 1.0;
    if (timeInNote < attack) env = timeInNote / attack;
    else if (timeInNote > noteDurationSeconds - release) env = (noteDurationSeconds - timeInNote) / release;
    env = Math.max(0, Math.min(1, env));

    // Combine fundamental sine wave + soft 2nd harmonic for richer sound
    let sampleVal = 0;
    if (freq > 0) {
      sampleVal = (Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(4 * Math.PI * freq * t) * 0.3) * env * 0.4;
    }
    
    const intSample = Math.floor(sampleVal * 32767);
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, intSample)), offset);
    offset += 2;
  }

  fs.writeFileSync(filepath, buffer);
  console.log(`Generated ${filepath}`);
}

// Note Frequencies: C4=261.63, E4=329.63, G4=392.00, A4=440.00, B4=493.88, C5=523.25, D5=587.33, E5=659.25
const tracks = [
  { file: 'song1.wav', duration: 12, notes: [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 261.63] }, // Top 50 Global - Chill Synth
  { file: 'song2.wav', duration: 10, notes: [329.63, 392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00] }, // Acoustic Groove
  { file: 'song3.wav', duration: 15, notes: [440.00, 523.25, 659.25, 587.33, 523.25, 440.00, 392.00, 440.00] }, // Midnight Serenade
  { file: 'song4.wav', duration: 11, notes: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25] }  // Lo-Fi Breeze
];

tracks.forEach(track => {
  createWavFile(path.join(publicSongsDir, track.file), track.duration, track.notes);
});
