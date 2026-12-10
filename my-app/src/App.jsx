import { useCallback, useEffect, useRef, useState } from 'react'
import { startBackgroundMusic } from './backgroundMusic.js'
import { playInstrumentNote } from './instrumentSynth.js'
import './App.css'

const MIXER_INSTRUMENTS = [
  { id: 'piano', name: 'Grand piano', detail: 'Warm keys', icon: '♬' },
  { id: 'synth', name: 'Synth lead', detail: 'Bright and airy', icon: '∿' },
  { id: 'bass', name: 'Bass', detail: 'Low and round', icon: '◖' },
  { id: 'guitar', name: 'Electric guitar', detail: 'Soft pluck', icon: '⌁' },
  { id: 'strings', name: 'Strings', detail: 'Smooth and full', icon: '〰' },
  { id: 'marimba', name: 'Marimba', detail: 'Bright and playful', icon: '▥' },
]

const WHITE_NOTE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const WHITE_SEMITONES = [0, 2, 4, 5, 7, 9, 11]
const BLACK_NOTES = [
  { name: 'C♯', semitone: 1, whiteGap: 1 },
  { name: 'D♯', semitone: 3, whiteGap: 2 },
  { name: 'F♯', semitone: 6, whiteGap: 4 },
  { name: 'G♯', semitone: 8, whiteGap: 5 },
  { name: 'A♯', semitone: 10, whiteGap: 6 },
]
const PIANO_OCTAVES = [4, 5]
const WHITE_KEY_COUNT = PIANO_OCTAVES.length * WHITE_NOTE_NAMES.length + 1
const PIANO_KEYBOARD_BINDINGS = [
  ['KeyZ', 'Z'], ['KeyS', 'S'], ['KeyX', 'X'], ['KeyD', 'D'], ['KeyC', 'C'],
  ['KeyV', 'V'], ['KeyG', 'G'], ['KeyB', 'B'], ['KeyH', 'H'], ['KeyN', 'N'],
  ['KeyJ', 'J'], ['KeyM', 'M'], ['Comma', ','], ['Digit1', '1'], ['Period', '.'],
  ['Digit2', '2'], ['Slash', '/'], ['KeyQ', 'Q'], ['Digit3', '3'], ['KeyW', 'W'],
  ['Digit4', '4'], ['KeyE', 'E'], ['Digit5', '5'], ['KeyR', 'R'], ['KeyT', 'T'],
]
const PIANO_KEY_SEMITONES = Object.fromEntries(
  PIANO_KEYBOARD_BINDINGS.map(([code], semitone) => [code, semitone]),
)
function getKeyboardBinding(frequency) {
  const semitone = Math.round(12 * Math.log2(frequency / 261.63))
  return PIANO_KEYBOARD_BINDINGS[semitone]?.[1]
}
const WHITE_KEYS = [
  ...PIANO_OCTAVES.flatMap((octave) => WHITE_NOTE_NAMES.map((name, index) => {
    const semitone = (octave - 4) * 12 + WHITE_SEMITONES[index]
    return {
      label: `${name}${octave}`,
      frequency: 261.63 * (2 ** (semitone / 12)),
    }
  })),
  { label: 'C6', frequency: 261.63 * (2 ** 2) },
]
const BLACK_KEYS = PIANO_OCTAVES.flatMap((octave, octaveIndex) => BLACK_NOTES.map((note) => {
  const semitone = (octave - 4) * 12 + note.semitone
  const whiteGap = octaveIndex * WHITE_NOTE_NAMES.length + note.whiteGap
  return {
    label: `${note.name}${octave}`,
    frequency: 261.63 * (2 ** (semitone / 12)),
    position: (whiteGap / WHITE_KEY_COUNT) * 100,
  }
}))

function createWebaRecorder(stream) {
  if (typeof window.MediaRecorder.isTypeSupported !== 'function') {
    throw new Error('This browser cannot confirm WEBA audio recording support.')
  }
  const mimeType = ['audio/webm;codecs=opus', 'audio/webm'].find((type) => (
    window.MediaRecorder.isTypeSupported(type)
  ))
  if (!mimeType) {
    throw new Error('WEBA audio recording is not supported by this browser.')
  }
  return new window.MediaRecorder(stream, { mimeType })
}

function downloadWeba(url, filename) {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
}

function BackgroundMusicControl() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isStarting, setIsStarting] = useState(false)
  const [error, setError] = useState('')
  const playbackRef = useRef(null)

  useEffect(() => () => {
    playbackRef.current?.stop()
  }, [])

  async function toggleMusic() {
    if (isStarting) return

    if (playbackRef.current) {
      playbackRef.current.stop()
      playbackRef.current = null
      setIsPlaying(false)
      setError('')
      return
    }

    if (!window.AudioContext) {
      setError('Background music is not supported by this browser.')
      return
    }

    setIsStarting(true)
    setError('')
    let stop

    try {
      const context = new window.AudioContext()
      stop = startBackgroundMusic(context)
      await context.resume()
      playbackRef.current = { stop }
      setIsPlaying(true)
    } catch (startError) {
      stop?.()
      setError(
        `Could not start music: ${
          startError instanceof Error ? startError.message : 'unknown audio error'
        }`,
      )
    } finally {
      setIsStarting(false)
    }
  }

  return (
    <div className="music-control">
      <button
        className={`music-toggle${isPlaying ? ' is-playing' : ''}`}
        type="button"
        onClick={toggleMusic}
        aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
        aria-pressed={isPlaying}
        disabled={isStarting}
      >
        <span className="music-toggle-icon" aria-hidden="true">♫</span>
        <span>{isStarting ? 'Starting…' : isPlaying ? 'Music on' : 'Music off'}</span>
      </button>
      {error && <span className="music-error" role="status">{error}</span>}
    </div>
  )
}

function Soundmark() {
  return (
    <svg
      className="soundmark"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 26v-4m8 11V15m8 21V12m8 23V17m8 9v-4"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ScreenHeader({ title, description }) {
  return (
    <div className="screen-heading">
      <p className="screen-eyebrow">SOUNDMIX STUDIO</p>
      <h1>{title}</h1>
      <p className="screen-description">{description}</p>
    </div>
  )
}

function App() {
  const [authMode, setAuthMode] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [screen, setScreen] = useState('welcome')
  const [isRecording, setIsRecording] = useState(false)
  const [recordingError, setRecordingError] = useState('')
  const [recordingUrl, setRecordingUrl] = useState('')
  const [studioNotice, setStudioNotice] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [remixLink, setRemixLink] = useState('')
  const [remixError, setRemixError] = useState('')
  const [isDraggingAudio, setIsDraggingAudio] = useState(false)
  const [mixerSourceUrl, setMixerSourceUrl] = useState('')
  const [mixerSourceObjectUrl, setMixerSourceObjectUrl] = useState('')
  const [mixerSourceName, setMixerSourceName] = useState('')
  const [mixerError, setMixerError] = useState('')
  const [sourceError, setSourceError] = useState('')
  const [sourceVolume, setSourceVolume] = useState(0.75)
  const [selectedInstruments, setSelectedInstruments] = useState(['piano'])
  const [instrumentVolumes, setInstrumentVolumes] = useState(
    Object.fromEntries(MIXER_INSTRUMENTS.map(({ id }) => [id, 0.65])),
  )
  const [isPianoRecording, setIsPianoRecording] = useState(false)
  const [pianoRecordingUrl, setPianoRecordingUrl] = useState('')
  const [pianoRecordingError, setPianoRecordingError] = useState('')
  const [pianoRecordingNotice, setPianoRecordingNotice] = useState('')
  const [shareMessage, setShareMessage] = useState('')
  const mediaRecorderRef = useRef(null)
  const recordingStreamRef = useRef(null)
  const recordingChunksRef = useRef([])
  const recordingUrlRef = useRef('')
  const instrumentContextRef = useRef(null)
  const instrumentRecordingDestinationRef = useRef(null)
  const pianoRecorderRef = useRef(null)
  const pianoRecordingChunksRef = useRef([])
  const pianoRecordingUrlRef = useRef('')
  const sourceAudioRef = useRef(null)
  const pressedPianoKeysRef = useRef(new Set())

  function openAuth(mode) {
    setSubmitted(false)
    setAuthMode(mode)
  }

  function closeAuth() {
    setAuthMode('')
    setSubmitted(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
  }

  function enterStudio() {
    setAuthMode('')
    setSubmitted(false)
    setScreen('sound')
  }

  function returnHome() {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
    if (pianoRecorderRef.current?.state === 'recording') {
      pianoRecorderRef.current.stop()
      setIsPianoRecording(false)
    }
    setScreen('welcome')
  }

  function clearRecording() {
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current)
      recordingUrlRef.current = ''
    }
    setRecordingUrl('')
  }

  useEffect(() => () => {
    mediaRecorderRef.current?.stop()
    if (pianoRecorderRef.current?.state === 'recording') pianoRecorderRef.current.stop()
    recordingStreamRef.current?.getTracks().forEach((track) => track.stop())
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current)
    if (pianoRecordingUrlRef.current) URL.revokeObjectURL(pianoRecordingUrlRef.current)
    if (instrumentContextRef.current) {
      void instrumentContextRef.current.close().catch((error) => {
        console.error('Could not close the instrument audio context.', error)
      })
    }
  }, [])

  useEffect(() => {
    if (!mixerSourceObjectUrl) return undefined
    return () => URL.revokeObjectURL(mixerSourceObjectUrl)
  }, [mixerSourceObjectUrl])

  useEffect(() => {
    if (sourceAudioRef.current) sourceAudioRef.current.volume = sourceVolume
  }, [mixerSourceUrl, sourceVolume])

  async function toggleRecording() {
    setRecordingError('')

    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      setScreen('recorded')
      return
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError('Audio recording is not supported by this browser.')
      return
    }

    try {
      clearRecording()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      recordingStreamRef.current = stream
      const recorder = createWebaRecorder(stream)
      mediaRecorderRef.current = recorder
      recordingChunksRef.current = []
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data)
      })
      recorder.addEventListener('stop', () => {
        const recording = new Blob(recordingChunksRef.current, { type: recorder.mimeType })
        if (recording.size > 0) {
          const url = URL.createObjectURL(recording)
          recordingUrlRef.current = url
          setRecordingUrl(url)
        }
        stream.getTracks().forEach((track) => track.stop())
        recordingStreamRef.current = null
      }, { once: true })
      recorder.start()
      setIsRecording(true)
    } catch (error) {
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop())
      recordingStreamRef.current = null
      setRecordingError(
        error instanceof Error
          ? `Could not access your microphone: ${error.message}`
          : 'Could not access your microphone.',
      )
    }
  }

  function goToSoundScreen() {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
    setRecordingError('')
    setStudioNotice('')
    setShareMessage('')
    setScreen('sound')
  }

  function recordAnotherSound() {
    clearRecording()
    setRecordingError('')
    setStudioNotice('')
    setScreen('create')
  }

  function keepRecording() {
    downloadWeba(recordingUrlRef.current, 'soundmix-recording.weba')
    setStudioNotice('Your sound was downloaded as a WEBA file and is kept for this session.')
    setScreen('sound')
  }

  function deleteRecording() {
    clearRecording()
    setRecordingError('')
    setStudioNotice('Your sound was deleted.')
    setScreen('sound')
  }

  function handleAudioFile(file) {
    setRemixError('')

    if (!file) return

    const hasAudioType = file.type.startsWith('audio/')
    const hasAudioExtension = /\.(mp3|wav|ogg|oga|opus|m4a|aac|flac|webm)$/i.test(file.name)
    if (!hasAudioType && !hasAudioExtension) {
      setRemixError('Choose an audio file to start your remix.')
      return
    }

    setSelectedFile(file)
    setRemixLink('')
  }

  function handleAudioDrop(event) {
    event.preventDefault()
    setIsDraggingAudio(false)
    const file = event.dataTransfer.files[0]
    if (file) {
      handleAudioFile(file)
      return
    }

    const droppedLink = (
      event.dataTransfer.getData('text/uri-list').split('\n').find((line) => line && !line.startsWith('#'))
      || event.dataTransfer.getData('text/plain')
    ).trim()
    if (!droppedLink) return

    try {
      const url = new URL(droppedLink)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Unsupported link')
      setSelectedFile(null)
      setRemixLink(url.href)
      setRemixError('')
    } catch {
      setRemixError('Drop an audio file or a direct http(s) sound link.')
    }
  }

  function handleRemixSubmit(event) {
    event.preventDefault()
    setRemixError('')
    setMixerError('')
    setSourceError('')

    if (selectedFile) {
      const objectUrl = URL.createObjectURL(selectedFile)
      setMixerSourceUrl(objectUrl)
      setMixerSourceObjectUrl(objectUrl)
      setMixerSourceName(selectedFile.name)
    } else if (remixLink.trim()) {
      setMixerSourceUrl(remixLink.trim())
      setMixerSourceObjectUrl('')
      setMixerSourceName(remixLink.trim())
    } else {
      setRemixError('Add an audio file or paste a sound link to continue.')
      return
    }

    setScreen('mixer')
  }

  function toggleInstrument(instrumentId) {
    setSelectedInstruments((current) => (
      current.includes(instrumentId)
        ? current.filter((id) => id !== instrumentId)
        : [...current, instrumentId]
    ))
  }

  function clearPianoRecording() {
    if (pianoRecordingUrlRef.current) {
      URL.revokeObjectURL(pianoRecordingUrlRef.current)
      pianoRecordingUrlRef.current = ''
    }
    setPianoRecordingUrl('')
  }

  async function togglePianoRecording() {
    const recorder = pianoRecorderRef.current
    if (recorder?.state === 'recording') {
      recorder.stop()
      setIsPianoRecording(false)
      setScreen('piano-recorded')
      return
    }

    setPianoRecordingError('')
    if (selectedInstruments.length === 0) {
      setPianoRecordingError('Choose at least one instrument before recording.')
      return
    }
    if (!window.AudioContext || !window.MediaRecorder) {
      setPianoRecordingError('Piano recording is not supported by this browser.')
      return
    }

    try {
      clearPianoRecording()
      const context = instrumentContextRef.current ?? new window.AudioContext()
      instrumentContextRef.current = context
      const destination = instrumentRecordingDestinationRef.current
        ?? context.createMediaStreamDestination()
      instrumentRecordingDestinationRef.current = destination
      if (context.state === 'suspended') await context.resume()

      const pianoRecorder = createWebaRecorder(destination.stream)
      pianoRecorderRef.current = pianoRecorder
      pianoRecordingChunksRef.current = []
      pianoRecorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) pianoRecordingChunksRef.current.push(event.data)
      })
      pianoRecorder.addEventListener('stop', () => {
        const recording = new Blob(pianoRecordingChunksRef.current, { type: pianoRecorder.mimeType })
        if (recording.size > 0) {
          const url = URL.createObjectURL(recording)
          pianoRecordingUrlRef.current = url
          setPianoRecordingUrl(url)
        } else {
          setPianoRecordingError('No piano notes were captured. Try recording again.')
        }
      }, { once: true })
      pianoRecorder.start()
      setPianoRecordingNotice('')
      setIsPianoRecording(true)
    } catch (error) {
      setPianoRecordingError(
        error instanceof Error
          ? `Could not start piano recording: ${error.message}`
          : 'Could not start piano recording.',
      )
    }
  }

  function keepPianoRecording() {
    downloadWeba(pianoRecordingUrlRef.current, 'soundmix-piano-take.weba')
    setPianoRecordingNotice('Your piano take was downloaded as a WEBA file and is kept for this session.')
    setScreen('mixer')
  }

  function deletePianoRecording() {
    clearPianoRecording()
    setPianoRecordingError('')
    setPianoRecordingNotice('Your piano recording was deleted.')
    setScreen('mixer')
  }

  const playMixerNote = useCallback(async (frequency) => {
    if (selectedInstruments.length === 0) {
      setMixerError('Choose at least one instrument to play the piano.')
      return
    }
    if (!window.AudioContext) {
      setMixerError('Instrument playback is not supported by this browser.')
      return
    }

    setMixerError('')
    try {
      const context = instrumentContextRef.current ?? new window.AudioContext()
      instrumentContextRef.current = context
      if (context.state === 'suspended') await context.resume()

      const startTime = context.currentTime
      selectedInstruments.forEach((instrumentId) => {
        const instrument = MIXER_INSTRUMENTS.find(({ id }) => id === instrumentId)
        if (!instrument) return

        const volume = instrumentVolumes[instrumentId] * 0.12
        if (volume <= 0) return
        playInstrumentNote(
          context,
          instrumentId,
          frequency,
          volume,
          startTime,
          instrumentRecordingDestinationRef.current,
        )
      })
    } catch (error) {
      setMixerError(
        error instanceof Error
          ? `Could not play this instrument: ${error.message}`
          : 'Could not play this instrument.',
      )
    }
  }, [instrumentVolumes, selectedInstruments])

  useEffect(() => {
    if (screen !== 'mixer') return undefined

    function handlePianoKeyDown(event) {
      const semitone = PIANO_KEY_SEMITONES[event.code]
      const targetIsTextControl = event.target instanceof HTMLElement
        && event.target.matches('input, textarea, select, [contenteditable="true"]')
      if (
        semitone === undefined
        || event.repeat
        || event.altKey
        || event.ctrlKey
        || event.metaKey
        || targetIsTextControl
        || pressedPianoKeysRef.current.has(event.code)
      ) return

      event.preventDefault()
      pressedPianoKeysRef.current.add(event.code)
      playMixerNote(261.63 * (2 ** (semitone / 12)))
    }

    function handlePianoKeyUp(event) {
      pressedPianoKeysRef.current.delete(event.code)
    }

    function clearPressedPianoKeys() {
      pressedPianoKeysRef.current.clear()
    }

    window.addEventListener('keydown', handlePianoKeyDown)
    window.addEventListener('keyup', handlePianoKeyUp)
    window.addEventListener('blur', clearPressedPianoKeys)
    return () => {
      window.removeEventListener('keydown', handlePianoKeyDown)
      window.removeEventListener('keyup', handlePianoKeyUp)
      window.removeEventListener('blur', clearPressedPianoKeys)
      clearPressedPianoKeys()
    }
  }, [screen, playMixerNote])

  function handleShare(platform) {
    setShareMessage(`${platform} sharing is not connected yet. Your sound stays on this device.`)
  }

  return (
    <>
      <BackgroundMusicControl />
      <main className={`welcome-page${screen !== 'welcome' ? ' studio-page' : ''}`}>
        <div className="ambient ambient-one" aria-hidden="true" />
        <div className="ambient ambient-two" aria-hidden="true" />

        <header className="topbar">
          <button
            className="brand brand-button"
            type="button"
            onClick={returnHome}
            aria-label="Soundmix home"
          >
            <span className="brand-icon"><Soundmark /></span>
            <span>soundmix</span>
          </button>
          <span className="topbar-note">A little more you in every sound.</span>
        </header>

        <section className="welcome-card" id="home" aria-labelledby="welcome-title">
          <div className="visualizer" aria-hidden="true">
            <span /><span /><span /><span /><span /><span /><span />
            <span /><span /><span /><span /><span /><span /><span />
            <span /><span /><span /><span /><span /><span /><span />
          </div>

          <div className="welcome-content">
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR SOUND, YOUR SPACE</div>
            <div className="hero-mark"><Soundmark /></div>
            <h1 id="welcome-title">Welcome to <span>Soundmix</span></h1>
            <p className="tagline">Create and share sounds.</p>
            <p className="intro">
              Find your rhythm, make something new, and bring your favorite sounds
              together.
            </p>

            <div className="actions">
              <button className="button button-primary" onClick={() => openAuth('Log in')}>
                Log in <span aria-hidden="true">→</span>
              </button>
              <button className="button button-secondary" onClick={() => openAuth('Sign up')}>
                Sign up
              </button>
            </div>
            <p className="quiet-note">Good sounds are better shared.</p>
          </div>

          <div className="card-footer">
            <span><span className="status-dot" /> MADE FOR YOUR MOMENTS</span>
            <span>01 <i /> 01</span>
          </div>
        </section>

        <footer className="page-footer">
          <span>LISTEN CLOSELY.</span>
          <span className="footer-wave" aria-hidden="true">〰</span>
          <span>THERE’S A SOUND FOR THAT.</span>
        </footer>

        {authMode && (
          <div className="dialog-backdrop" onMouseDown={closeAuth}>
            <section
              className="auth-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="auth-title"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <button className="dialog-close" onClick={closeAuth} aria-label="Close">
                ×
              </button>
              <div className="dialog-mark"><Soundmark /></div>
              <p className="dialog-eyebrow">WELCOME TO YOUR SOUND</p>
              <h2 id="auth-title">{authMode} to Soundmix</h2>
              <p className="dialog-copy">
                {authMode === 'Sign up'
                  ? 'Create an account to start making and sharing.'
                  : 'Pick up right where your listening left off.'}
              </p>
              <form onSubmit={handleSubmit}>
                <label htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" placeholder="you@example.com" required />
                <label htmlFor="password">Password</label>
                <input id="password" name="password" type="password" placeholder="At least 8 characters" minLength="8" required />
                <button className="button button-primary dialog-submit" type="submit">
                  Continue <span aria-hidden="true">→</span>
                </button>
                {submitted && (
                  <>
                    <p className="form-message" role="status">
                      This is a prototype sign-in. Continue to explore the sound studio.
                    </p>
                    <button className="button button-secondary dialog-submit" type="button" onClick={enterStudio}>
                      Explore the studio <span aria-hidden="true">→</span>
                    </button>
                  </>
                )}
              </form>
            </section>
          </div>
        )}

        {screen !== 'welcome' && (
          <section className="studio-card" aria-live="polite">
            {screen === 'sound' && (
              <>
                <ScreenHeader
                  title="Your sound space"
                  description="What would you like to make today?"
                />
                {studioNotice && <p className="inline-success studio-notice" role="status">{studioNotice}</p>}
                <div className="sound-options">
                  <button className="studio-option" type="button" onClick={() => setScreen('create')}>
                    <span className="option-icon" aria-hidden="true">●</span>
                    <span className="option-copy">
                      <strong>Create sound</strong>
                      <small>Record something of your own</small>
                    </span>
                    <span className="option-arrow" aria-hidden="true">→</span>
                  </button>
                  <button className="studio-option" type="button" onClick={() => setScreen('remix')}>
                    <span className="option-icon option-icon-remix" aria-hidden="true">⟳</span>
                    <span className="option-copy">
                      <strong>Remix sound</strong>
                      <small>Bring in audio from your device</small>
                    </span>
                    <span className="option-arrow" aria-hidden="true">→</span>
                  </button>
                  <button className="studio-option" type="button" onClick={() => setScreen('share')}>
                    <span className="option-icon option-icon-share" aria-hidden="true">↗</span>
                    <span className="option-copy">
                      <strong>Share sound</strong>
                      <small>Pass a favorite along</small>
                    </span>
                    <span className="option-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
                <p className="studio-footnote"><span className="status-dot" /> YOUR NEXT SOUND STARTS HERE</p>
              </>
            )}

            {screen === 'create' && (
              <>
                <ScreenHeader
                  title="Create a sound"
                  description="Make a little noise. You can listen back before you leave."
                />
                <div className="recording-panel">
                  <div className={`recording-orb${isRecording ? ' is-recording' : ''}`} aria-hidden="true">
                    <Soundmark />
                  </div>
                  <p className="recording-prompt">
                    {isRecording ? 'Recording in progress…' : recordingUrl ? 'Your recording is ready' : 'Press record to play your sound'}
                  </p>
                  <button
                    className={`record-button${isRecording ? ' is-recording' : ''}`}
                    type="button"
                    onClick={toggleRecording}
                    aria-label={isRecording ? 'Stop recording' : 'Start recording'}
                  >
                    <span aria-hidden="true" />
                    {isRecording ? 'Stop recording' : 'Start recording'}
                  </button>
                  {recordingUrl && <audio className="recording-player" controls src={recordingUrl}>Your browser cannot play this recording.</audio>}
                  {recordingError && <p className="inline-error" role="alert">{recordingError}</p>}
                </div>
                <button className="text-back" type="button" onClick={goToSoundScreen}>← Back to sounds</button>
              </>
            )}

            {screen === 'recorded' && (
              <>
                <ScreenHeader
                  title="You sound awesome!"
                  description="What would you like to do with your sound?"
                />
                <div className="recorded-panel">
                  <div className="recorded-mark" aria-hidden="true"><Soundmark /></div>
                  {recordingUrl ? (
                    <audio className="recording-player" controls src={recordingUrl}>
                      Your browser cannot play this recording.
                    </audio>
                  ) : (
                    <p className="recording-prompt">Finishing your sound…</p>
                  )}
                  {recordingError && <p className="inline-error" role="alert">{recordingError}</p>}
                </div>
                <div className="recorded-actions">
                  <button className="button button-primary" type="button" onClick={() => setScreen('keep-confirm')} disabled={!recordingUrl}>
                    Keep sound <span aria-hidden="true">→</span>
                  </button>
                  <button className="button button-secondary" type="button" onClick={() => setScreen('delete-confirm')} disabled={!recordingUrl}>
                    Delete sound
                  </button>
                  <button className="text-back" type="button" onClick={recordAnotherSound}>
                    Record a new sound
                  </button>
                </div>
              </>
            )}

            {screen === 'keep-confirm' && (
              <>
                <ScreenHeader
                  title="Keep this sound?"
                  description="Keep it in Soundmix and download a WEBA copy to your device."
                />
                <div className="confirmation-panel">
                  <div className="confirmation-icon keep-icon" aria-hidden="true">✓</div>
                  {recordingUrl && <audio className="recording-player" controls src={recordingUrl}>Your browser cannot play this recording.</audio>}
                  <div className="confirmation-actions">
                    <button className="button button-primary" type="button" onClick={keepRecording} disabled={!recordingUrl}>
                      Yes, keep sound
                    </button>
                    <button className="button button-secondary" type="button" onClick={() => setScreen('recorded')}>
                      Go back
                    </button>
                  </div>
                </div>
              </>
            )}

            {screen === 'delete-confirm' && (
              <>
                <ScreenHeader
                  title="Delete this sound?"
                  description="This recording will be removed from this session."
                />
                <div className="confirmation-panel">
                  <div className="confirmation-icon delete-icon" aria-hidden="true">×</div>
                  {recordingUrl && <audio className="recording-player" controls src={recordingUrl}>Your browser cannot play this recording.</audio>}
                  <div className="confirmation-actions">
                    <button className="button button-danger" type="button" onClick={deleteRecording}>
                      Yes, delete sound
                    </button>
                    <button className="button button-secondary" type="button" onClick={() => setScreen('recorded')}>
                      Go back
                    </button>
                  </div>
                </div>
              </>
            )}

            {screen === 'remix' && (
              <>
                <ScreenHeader
                  title="Remix a sound"
                  description="Drop in an audio file or paste a direct link to get started."
                />
                <form className="remix-form" onSubmit={handleRemixSubmit}>
                  <label
                    className={`upload-area${isDraggingAudio ? ' is-dragging' : ''}`}
                    htmlFor="audio-file"
                    onDragOver={(event) => {
                      event.preventDefault()
                      setIsDraggingAudio(true)
                    }}
                    onDragLeave={() => setIsDraggingAudio(false)}
                    onDrop={handleAudioDrop}
                  >
                    <span className="upload-icon" aria-hidden="true">↑</span>
                    <strong>{selectedFile ? selectedFile.name : 'Choose a file from your device'}</strong>
                    <small>{selectedFile ? 'Audio selected · drop another file to replace it' : 'Browse or drag an audio file here'}</small>
                    <input
                      id="audio-file"
                      type="file"
                      accept="audio/*"
                      onChange={(event) => {
                        handleAudioFile(event.target.files?.[0])
                      }}
                    />
                  </label>
                  <div className="form-divider"><span>OR</span></div>
                  <label className="field-label" htmlFor="remix-link">Paste a link to a sound</label>
                  <input
                    className="studio-input"
                    id="remix-link"
                    type="url"
                    value={remixLink}
                    onChange={(event) => {
                      setRemixLink(event.target.value)
                      setSelectedFile(null)
                      setRemixError('')
                    }}
                    placeholder="https://example.com/my-sound.mp3"
                  />
                  <button className="button button-primary remix-submit" type="submit" disabled={!selectedFile && !remixLink.trim()}>
                    Open the mixer <span aria-hidden="true">→</span>
                  </button>
                  {remixError && <p className="inline-error" role="alert">{remixError}</p>}
                </form>
                <button className="text-back" type="button" onClick={goToSoundScreen}>← Back to sounds</button>
              </>
            )}

            {screen === 'mixer' && (
              <>
                <ScreenHeader
                  title="Build your remix"
                  description="Choose your instruments, set the levels, and play a note."
                />
                <div className="mixer-workspace">
                  <section className="mixer-source" aria-label="Source sound track">
                    <div className="mixer-track-heading">
                      <span className="mixer-track-icon" aria-hidden="true">♫</span>
                      <span className="mixer-track-copy">
                        <strong>Source sound</strong>
                        <small title={mixerSourceName}>{mixerSourceName}</small>
                      </span>
                      <span className="track-live"><span className="status-dot" /> SOURCE</span>
                    </div>
                    <audio
                      ref={sourceAudioRef}
                      className="mixer-audio"
                      controls
                      src={mixerSourceUrl}
                      onError={() => setSourceError('This sound could not be played. Try a direct audio file link or upload the audio instead.')}
                    >
                      Your browser cannot play this audio source.
                    </audio>
                    {sourceError && <p className="inline-error mixer-error" role="alert">{sourceError}</p>}
                    <label className="source-volume">
                      <span>Source volume</span>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={sourceVolume}
                        onChange={(event) => setSourceVolume(Number(event.target.value))}
                        aria-label="Source sound volume"
                      />
                    </label>
                  </section>

                  <section className="instrument-section" aria-labelledby="instrument-heading">
                    <div className="mixer-section-heading">
                      <div>
                        <p className="share-label">YOUR TRACKS</p>
                        <h2 id="instrument-heading">Pick your instruments</h2>
                      </div>
                      <span className="instrument-count">{selectedInstruments.length} selected</span>
                    </div>
                    <div className="instrument-grid">
                      {MIXER_INSTRUMENTS.map((instrument) => {
                        const isSelected = selectedInstruments.includes(instrument.id)
                        return (
                          <article className={`instrument-card${isSelected ? ' is-selected' : ''}`} key={instrument.id}>
                            <button
                              className="instrument-select"
                              type="button"
                              onClick={() => toggleInstrument(instrument.id)}
                              aria-pressed={isSelected}
                            >
                              <span className="instrument-icon" aria-hidden="true">{instrument.icon}</span>
                              <span className="instrument-copy">
                                <strong>{instrument.name}</strong>
                                <small>{instrument.detail}</small>
                              </span>
                              <span className="instrument-state">{isSelected ? 'ON' : '+'}</span>
                            </button>
                            <label className="instrument-volume">
                              <span>VOL</span>
                              <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.01"
                                value={instrumentVolumes[instrument.id]}
                                disabled={!isSelected}
                                onChange={(event) => setInstrumentVolumes((current) => ({
                                  ...current,
                                  [instrument.id]: Number(event.target.value),
                                }))}
                                aria-label={`${instrument.name} volume`}
                              />
                            </label>
                          </article>
                        )
                      })}
                    </div>
                  </section>

                  <section className="piano-section" aria-labelledby="piano-heading">
                    <div className="mixer-section-heading piano-heading">
                      <div>
                        <p className="share-label">PLAY A PART</p>
                        <h2 id="piano-heading">Piano</h2>
                      </div>
                      <span className="piano-hint">Tap multiple keys or play keyboard chords (hover for key tips)</span>
                    </div>
                    <div className="piano-keyboard" aria-label="Two octave piano keyboard">
                      <div className="piano-keyboard-surface">
                        <div className="white-keys">
                          {WHITE_KEYS.map((key) => (
                            <button
                              className="piano-key piano-key-white"
                              type="button"
                              key={key.label}
                              aria-label={`Play ${key.label}`}
                              title={`Keyboard: ${getKeyboardBinding(key.frequency)}`}
                              onPointerDown={() => playMixerNote(key.frequency)}
                              onClick={(event) => {
                                if (event.detail === 0) playMixerNote(key.frequency)
                              }}
                            >
                              <span>{key.label}</span>
                            </button>
                          ))}
                        </div>
                        <div className="black-keys">
                          {BLACK_KEYS.map((key) => (
                            <button
                              className="piano-key piano-key-black"
                              type="button"
                              key={key.label}
                              style={{ left: `${key.position}%` }}
                              aria-label={`Play ${key.label}`}
                              title={`Keyboard: ${getKeyboardBinding(key.frequency)}`}
                              onPointerDown={() => playMixerNote(key.frequency)}
                              onClick={(event) => {
                                if (event.detail === 0) playMixerNote(key.frequency)
                              }}
                            >
                              <span>{key.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="piano-recording-controls">
                      <button
                        className={`record-button piano-record-button${isPianoRecording ? ' is-recording' : ''}`}
                        type="button"
                        onClick={togglePianoRecording}
                        aria-pressed={isPianoRecording}
                      >
                        <span aria-hidden="true" />
                        {isPianoRecording ? 'Stop and review' : 'Record piano'}
                      </button>
                      {pianoRecordingUrl && (
                        <audio className="piano-recording-player" controls src={pianoRecordingUrl}>
                          Your browser cannot play this recording.
                        </audio>
                      )}
                    </div>
                    {pianoRecordingError && <p className="inline-error mixer-error" role="alert">{pianoRecordingError}</p>}
                    {pianoRecordingNotice && <p className="inline-success mixer-error" role="status">{pianoRecordingNotice}</p>}
                    {mixerError && <p className="inline-error mixer-error" role="alert">{mixerError}</p>}
                  </section>
                </div>
                <button className="text-back" type="button" disabled={isPianoRecording} onClick={() => setScreen('remix')}>← Change sound source</button>
              </>
            )}

            {screen === 'piano-recorded' && (
              <>
                <ScreenHeader
                  title="Nice playing!"
                  description="Listen to your piano take. What would you like to do with it?"
                />
                <div className="recorded-panel">
                  <div className="recorded-mark" aria-hidden="true"><Soundmark /></div>
                  {pianoRecordingUrl ? (
                    <audio className="recording-player" controls src={pianoRecordingUrl}>
                      Your browser cannot play this recording.
                    </audio>
                  ) : (
                    <p className="recording-prompt">Finishing your recording…</p>
                  )}
                  {pianoRecordingError && <p className="inline-error" role="alert">{pianoRecordingError}</p>}
                </div>
                <div className="recorded-actions">
                  <button className="button button-primary" type="button" onClick={() => setScreen('piano-keep-confirm')} disabled={!pianoRecordingUrl}>
                    Keep sound <span aria-hidden="true">→</span>
                  </button>
                  <button className="button button-secondary" type="button" onClick={() => setScreen('piano-delete-confirm')} disabled={!pianoRecordingUrl}>
                    Delete sound
                  </button>
                  <button
                    className="text-back"
                    type="button"
                    onClick={() => {
                      clearPianoRecording()
                      setPianoRecordingError('')
                      setPianoRecordingNotice('')
                      setScreen('mixer')
                    }}
                  >
                    Record a new take
                  </button>
                </div>
              </>
            )}

            {screen === 'piano-keep-confirm' && (
              <>
                <ScreenHeader
                  title="Keep this sound?"
                  description="Keep it in Soundmix and download a WEBA copy to your device."
                />
                <div className="confirmation-panel">
                  <div className="confirmation-icon keep-icon" aria-hidden="true">✓</div>
                  {pianoRecordingUrl && (
                    <audio className="recording-player" controls src={pianoRecordingUrl}>
                      Your browser cannot play this recording.
                    </audio>
                  )}
                  <div className="confirmation-actions">
                    <button className="button button-primary" type="button" onClick={keepPianoRecording}>
                      Yes, keep sound
                    </button>
                    <button className="button button-secondary" type="button" onClick={() => setScreen('piano-recorded')}>
                      Go back
                    </button>
                  </div>
                </div>
              </>
            )}

            {screen === 'piano-delete-confirm' && (
              <>
                <ScreenHeader
                  title="Delete this sound?"
                  description="This piano take will be removed from this session."
                />
                <div className="confirmation-panel">
                  <div className="confirmation-icon delete-icon" aria-hidden="true">×</div>
                  {pianoRecordingUrl && (
                    <audio className="recording-player" controls src={pianoRecordingUrl}>
                      Your browser cannot play this recording.
                    </audio>
                  )}
                  <div className="confirmation-actions">
                    <button className="button button-danger" type="button" onClick={deletePianoRecording}>
                      Yes, delete sound
                    </button>
                    <button className="button button-secondary" type="button" onClick={() => setScreen('piano-recorded')}>
                      Go back
                    </button>
                  </div>
                </div>
              </>
            )}

            {screen === 'share' && (
              <>
                <ScreenHeader
                  title="Share a sound"
                  description="Choose where you would like to share."
                />
                <div className="share-panel">
                  <p className="share-label">SHARE WITH</p>
                  <div className="share-options">
                    {['Google', 'Instagram', 'Facebook', 'TikTok'].map((platform) => (
                      <button
                        className="share-option"
                        type="button"
                        key={platform}
                        onClick={() => handleShare(platform)}
                      >
                        <span className={`share-platform-icon ${platform.toLowerCase()}`} aria-hidden="true">
                          {platform === 'Google' ? 'G' : platform === 'Instagram' ? '◎' : platform === 'Facebook' ? 'f' : '♪'}
                        </span>
                        {platform}
                        <span className="option-arrow" aria-hidden="true">→</span>
                      </button>
                    ))}
                  </div>
                  {shareMessage && <p className="inline-success" role="status">{shareMessage}</p>}
                  <p className="share-note">Social sharing is a preview in this prototype.</p>
                </div>
                <button className="text-back" type="button" onClick={goToSoundScreen}>← Back to sounds</button>
              </>
            )}
          </section>
        )}
      </main>
    </>
  )
}

export default App
