function addToDestinations(context, node, recordingDestination) {
  node.connect(context.destination)
  if (recordingDestination) node.connect(recordingDestination)
}

function createEnvelope(context, startTime, volume, attack, duration) {
  const envelope = context.createGain()
  envelope.gain.setValueAtTime(0.0001, startTime)
  envelope.gain.exponentialRampToValueAtTime(volume, startTime + attack)
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)
  return envelope
}

function createTone(context, frequency, type, startTime, stopTime, envelope, detune = 0) {
  const oscillator = context.createOscillator()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, startTime)
  oscillator.detune.setValueAtTime(detune, startTime)
  oscillator.connect(envelope)
  oscillator.start(startTime)
  oscillator.stop(stopTime)
  oscillator.addEventListener('ended', () => {
    oscillator.disconnect()
  }, { once: true })
  return oscillator
}

function playPiano(context, frequency, volume, startTime, recordingDestination) {
  const duration = 1.6
  const stopTime = startTime + duration + 0.08
  const envelope = createEnvelope(context, startTime, volume, 0.008, duration)
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(5200, startTime)
  filter.frequency.exponentialRampToValueAtTime(1400, startTime + duration)
  envelope.connect(filter)
  addToDestinations(context, filter, recordingDestination)

  ;[
    [1, 'triangle', 1],
    [2, 'sine', 0.28],
    [3, 'sine', 0.12],
  ].forEach(([ratio, type, level]) => {
    const partialGain = context.createGain()
    partialGain.gain.value = level
    const oscillator = context.createOscillator()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency * ratio, startTime)
    oscillator.connect(partialGain)
    partialGain.connect(envelope)
    oscillator.start(startTime)
    oscillator.stop(stopTime)
    oscillator.addEventListener('ended', () => {
      oscillator.disconnect()
      partialGain.disconnect()
      if (ratio === 3) {
        envelope.disconnect()
        filter.disconnect()
      }
    }, { once: true })
  })

  const frameCount = Math.floor(context.sampleRate * 0.025)
  const buffer = context.createBuffer(1, frameCount, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < frameCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount)
  }
  const hammer = context.createBufferSource()
  const hammerGain = context.createGain()
  hammer.buffer = buffer
  hammerGain.gain.setValueAtTime(volume * 0.18, startTime)
  hammerGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.03)
  hammer.connect(hammerGain)
  hammerGain.connect(filter)
  hammer.start(startTime)
  hammer.stop(startTime + 0.03)
  hammer.addEventListener('ended', () => {
    hammer.disconnect()
    hammerGain.disconnect()
  }, { once: true })
}

function playSynth(context, frequency, volume, startTime, recordingDestination) {
  const duration = 1.15
  const stopTime = startTime + duration + 0.1
  const envelope = createEnvelope(context, startTime, volume, 0.075, duration)
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(850, startTime)
  filter.frequency.exponentialRampToValueAtTime(4800, startTime + 0.12)
  filter.frequency.exponentialRampToValueAtTime(900, startTime + duration)
  filter.Q.value = 4
  envelope.connect(filter)
  addToDestinations(context, filter, recordingDestination)
  createTone(context, frequency, 'sawtooth', startTime, stopTime, envelope, -7)
  createTone(context, frequency, 'sawtooth', startTime, stopTime, envelope, 7)
  window.setTimeout(() => {
    envelope.disconnect()
    filter.disconnect()
  }, (duration + 0.2) * 1000)
}

function playBass(context, frequency, volume, startTime, recordingDestination) {
  const bassFrequency = frequency * 0.5
  const duration = 1.3
  const stopTime = startTime + duration + 0.1
  const envelope = createEnvelope(context, startTime, volume * 1.25, 0.015, duration)
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(700, startTime)
  filter.frequency.exponentialRampToValueAtTime(180, startTime + 0.32)
  filter.Q.value = 2
  envelope.connect(filter)
  addToDestinations(context, filter, recordingDestination)
  createTone(context, bassFrequency, 'triangle', startTime, stopTime, envelope)
  createTone(context, bassFrequency * 2, 'sine', startTime, stopTime, envelope)
  window.setTimeout(() => {
    envelope.disconnect()
    filter.disconnect()
  }, (duration + 0.2) * 1000)
}

function playGuitar(context, frequency, volume, startTime, recordingDestination) {
  const duration = 0.72
  const stopTime = startTime + duration + 0.12
  const envelope = createEnvelope(context, startTime, volume, 0.006, duration)
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(2400, startTime)
  filter.frequency.exponentialRampToValueAtTime(650, startTime + duration)
  filter.Q.value = 3
  const distortion = context.createWaveShaper()
  const curve = new Float32Array(256)
  for (let index = 0; index < curve.length; index += 1) {
    const x = (index * 2) / (curve.length - 1) - 1
    curve[index] = Math.tanh(x * 2.4)
  }
  distortion.curve = curve
  distortion.oversample = '2x'
  envelope.connect(filter)
  filter.connect(distortion)
  addToDestinations(context, distortion, recordingDestination)
  createTone(context, frequency, 'triangle', startTime, stopTime, envelope)
  createTone(context, frequency * 2, 'sine', startTime, stopTime, envelope)
  createTone(context, frequency * 3, 'sine', startTime, stopTime, envelope)
  window.setTimeout(() => {
    envelope.disconnect()
    filter.disconnect()
    distortion.disconnect()
  }, (duration + 0.2) * 1000)
}

function playStrings(context, frequency, volume, startTime, recordingDestination) {
  const duration = 1.8
  const stopTime = startTime + duration + 0.15
  const envelope = createEnvelope(context, startTime, volume * 0.9, 0.22, duration)
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(2800, startTime)
  filter.Q.value = 0.7
  envelope.connect(filter)
  addToDestinations(context, filter, recordingDestination)

  const vibrato = context.createOscillator()
  const vibratoDepth = context.createGain()
  vibrato.frequency.value = 5.2
  vibratoDepth.gain.value = 7
  vibrato.connect(vibratoDepth)

  ;[-11, -4, 5, 12].forEach((detune) => {
    const oscillator = context.createOscillator()
    oscillator.type = 'sawtooth'
    oscillator.frequency.setValueAtTime(frequency, startTime)
    oscillator.detune.setValueAtTime(detune, startTime)
    vibratoDepth.connect(oscillator.frequency)
    oscillator.connect(envelope)
    oscillator.start(startTime)
    oscillator.stop(stopTime)
  })
  vibrato.start(startTime)
  vibrato.stop(stopTime)
  window.setTimeout(() => {
    vibrato.disconnect()
    vibratoDepth.disconnect()
    envelope.disconnect()
    filter.disconnect()
  }, (duration + 0.25) * 1000)
}

function playMarimba(context, frequency, volume, startTime, recordingDestination) {
  const duration = 0.62
  const stopTime = startTime + duration + 0.08
  const envelope = createEnvelope(context, startTime, volume, 0.004, duration)
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = frequency * 4
  filter.Q.value = 1.2
  envelope.connect(filter)
  addToDestinations(context, filter, recordingDestination)
  ;[
    [1, 'sine', 1],
    [3.98, 'sine', 0.22],
    [9.2, 'sine', 0.08],
  ].forEach(([ratio, type, level]) => {
    const partialEnvelope = context.createGain()
    partialEnvelope.gain.value = level
    partialEnvelope.connect(envelope)
    const oscillator = context.createOscillator()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency * ratio, startTime)
    oscillator.connect(partialEnvelope)
    oscillator.start(startTime)
    oscillator.stop(stopTime)
  })
  window.setTimeout(() => {
    envelope.disconnect()
    filter.disconnect()
  }, (duration + 0.15) * 1000)
}

export function playInstrumentNote(context, instrumentId, frequency, volume, startTime, recordingDestination) {
  switch (instrumentId) {
    case 'piano':
      playPiano(context, frequency, volume, startTime, recordingDestination)
      break
    case 'synth':
      playSynth(context, frequency, volume, startTime, recordingDestination)
      break
    case 'bass':
      playBass(context, frequency, volume, startTime, recordingDestination)
      break
    case 'guitar':
      playGuitar(context, frequency, volume, startTime, recordingDestination)
      break
    case 'strings':
      playStrings(context, frequency, volume, startTime, recordingDestination)
      break
    case 'marimba':
      playMarimba(context, frequency, volume, startTime, recordingDestination)
      break
  }
}
