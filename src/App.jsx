import { useState, useRef, useCallback } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001'

const STEPS = {
  INTRO: 'intro',
  HEIGHT_INPUT: 'height_input',
  FRONT_PHOTO: 'front_photo',
  SIDE_PHOTO: 'side_photo',
  PROCESSING: 'processing',
  RESULTS: 'results',
}

function App() {
  const [step, setStep] = useState(STEPS.INTRO)
  const [height, setHeight] = useState('')
  const [heightUnit, setHeightUnit] = useState('cm') // cm or ft
  const [feetInches, setFeetInches] = useState({ feet: '', inches: '' })
  const [frontImage, setFrontImage] = useState(null)
  const [sideImage, setSideImage] = useState(null)
  const [measurements, setMeasurements] = useState(null)
  const [error, setError] = useState(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [captureType, setCaptureType] = useState('front') // 'front' or 'side'

  const videoRef = useRef(null)
  const streamRef = useRef(null)

  // Convert feet/inches to cm
  const getHeightInCm = () => {
    if (heightUnit === 'cm') {
      return parseFloat(height)
    } else {
      const feet = parseFloat(feetInches.feet) || 0
      const inches = parseFloat(feetInches.inches) || 0
      return Math.round((feet * 30.48) + (inches * 2.54))
    }
  }

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Use back camera on mobile
          width: { ideal: 1280 },
          height: { ideal: 1920 }, // Portrait for full body
        }
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        streamRef.current = stream
        setCameraActive(true)
      }
    } catch (err) {
      console.error('Camera error:', err)
      setError('Could not access camera. Please allow camera permissions.')
    }
  }, [])

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }, [])

  // Capture photo from video
  const capturePhoto = useCallback(() => {
    if (!videoRef.current) return null

    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)

    // Convert to blob
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve({
          blob,
          dataUrl: canvas.toDataURL('image/jpeg', 0.9)
        })
      }, 'image/jpeg', 0.9)
    })
  }, [])

  // Handle front photo capture
  const handleCaptureFront = async () => {
    const photo = await capturePhoto()
    if (photo) {
      setFrontImage(photo)
      stopCamera()
      setCaptureType('side')
      setStep(STEPS.SIDE_PHOTO)
    }
  }

  // Handle side photo capture
  const handleCaptureSide = async () => {
    const photo = await capturePhoto()
    if (photo) {
      setSideImage(photo)
      stopCamera()
      processImages(frontImage, photo)
    }
  }

  // Skip side photo
  const handleSkipSide = () => {
    stopCamera()
    processImages(frontImage, null)
  }

  // Send images to backend
  const processImages = async (front, side) => {
    setStep(STEPS.PROCESSING)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('front', front.blob, 'front.jpg')
      if (side) {
        formData.append('left_side', side.blob, 'side.jpg')
      }
      formData.append('height_cm', getHeightInCm().toString())

      const response = await fetch(`${API_URL}/upload_images`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process images')
      }

      setMeasurements(data.measurements)
      setStep(STEPS.RESULTS)
    } catch (err) {
      console.error('Processing error:', err)
      setError(err.message || 'Failed to process images. Please try again.')
      setStep(STEPS.FRONT_PHOTO)
    }
  }

  // Start front photo capture
  const handleStartFrontCapture = () => {
    setCaptureType('front')
    setStep(STEPS.FRONT_PHOTO)
    startCamera()
  }

  // Start side photo capture
  const handleStartSideCapture = () => {
    startCamera()
  }

  // Reset flow
  const handleReset = () => {
    stopCamera()
    setStep(STEPS.INTRO)
    setHeight('')
    setFeetInches({ feet: '', inches: '' })
    setFrontImage(null)
    setSideImage(null)
    setMeasurements(null)
    setError(null)
  }

  // Validate height
  const isHeightValid = () => {
    if (heightUnit === 'cm') {
      const h = parseFloat(height)
      return h >= 100 && h <= 250
    } else {
      const feet = parseFloat(feetInches.feet) || 0
      const inches = parseFloat(feetInches.inches) || 0
      const totalInches = feet * 12 + inches
      return totalInches >= 39 && totalInches <= 98 // ~100cm to ~250cm
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Body Measurement Tool</h1>
        <p className="subtitle">AI-powered measurements for custom clothing</p>
      </header>

      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      <main>
        {/* INTRO */}
        {step === STEPS.INTRO && (
          <div className="step-content intro">
            <h2>Get Your Measurements</h2>
            <div className="requirements">
              <h3>What you'll need:</h3>
              <ul>
                <li>Form-fitting clothing (or tight clothes)</li>
                <li>Well-lit space</li>
                <li>Someone to take your photo (or use timer)</li>
                <li>Stand about 2-3 meters from camera</li>
              </ul>
            </div>
            <div className="instructions">
              <h3>How it works:</h3>
              <ol>
                <li>Enter your height (for calibration)</li>
                <li>Take a front-facing photo</li>
                <li>Take a side photo (optional, improves accuracy)</li>
                <li>Get your measurements instantly</li>
              </ol>
            </div>
            <button className="primary-btn" onClick={() => setStep(STEPS.HEIGHT_INPUT)}>
              Start Measuring
            </button>
          </div>
        )}

        {/* HEIGHT INPUT */}
        {step === STEPS.HEIGHT_INPUT && (
          <div className="step-content height-step">
            <h2>Enter Your Height</h2>
            <p>We use your height to accurately calculate measurements</p>

            <div className="height-input-container">
              <div className="unit-toggle">
                <button
                  className={heightUnit === 'cm' ? 'active' : ''}
                  onClick={() => setHeightUnit('cm')}
                >
                  Centimeters
                </button>
                <button
                  className={heightUnit === 'ft' ? 'active' : ''}
                  onClick={() => setHeightUnit('ft')}
                >
                  Feet & Inches
                </button>
              </div>

              {heightUnit === 'cm' ? (
                <div className="input-group">
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="175"
                    min="100"
                    max="250"
                  />
                  <span className="unit">cm</span>
                </div>
              ) : (
                <div className="input-group feet-inches">
                  <input
                    type="number"
                    value={feetInches.feet}
                    onChange={(e) => setFeetInches({ ...feetInches, feet: e.target.value })}
                    placeholder="5"
                    min="3"
                    max="8"
                  />
                  <span className="unit">ft</span>
                  <input
                    type="number"
                    value={feetInches.inches}
                    onChange={(e) => setFeetInches({ ...feetInches, inches: e.target.value })}
                    placeholder="9"
                    min="0"
                    max="11"
                  />
                  <span className="unit">in</span>
                </div>
              )}

              {isHeightValid() && (
                <p className="height-preview">
                  Your height: {getHeightInCm()} cm
                </p>
              )}
            </div>

            <div className="camera-controls">
              <button className="secondary-btn" onClick={handleReset}>Back</button>
              <button
                className="primary-btn"
                onClick={handleStartFrontCapture}
                disabled={!isHeightValid()}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* FRONT PHOTO */}
        {step === STEPS.FRONT_PHOTO && (
          <div className="step-content camera-step">
            <h2>Front Photo</h2>
            <p>Stand facing the camera with your full body visible, arms slightly away from body</p>

            <div className="camera-container">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={() => videoRef.current?.play()}
              />

              <div className="body-guide">
                <svg viewBox="0 0 200 500" className="silhouette-guide">
                  <ellipse cx="100" cy="40" rx="30" ry="35" fill="none" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                  <line x1="70" y1="75" x2="50" y2="200" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                  <line x1="130" y1="75" x2="150" y2="200" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                  <line x1="100" y1="75" x2="100" y2="250" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                  <ellipse cx="100" cy="150" rx="45" ry="30" fill="none" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                  <ellipse cx="100" cy="220" rx="35" ry="25" fill="none" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                  <line x1="80" y1="250" x2="70" y2="400" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                  <line x1="120" y1="250" x2="130" y2="400" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                </svg>
              </div>

              <div className="pose-indicator">
                Align your body with the guide
              </div>
            </div>

            <div className="camera-controls">
              <button className="secondary-btn" onClick={() => { stopCamera(); setStep(STEPS.HEIGHT_INPUT); }}>
                Back
              </button>
              <button className="primary-btn" onClick={handleCaptureFront}>
                Capture Front Photo
              </button>
            </div>
          </div>
        )}

        {/* SIDE PHOTO */}
        {step === STEPS.SIDE_PHOTO && (
          <div className="step-content camera-step">
            <h2>Side Photo (Optional)</h2>
            <p>Turn 90° to your left and stand with arms at sides</p>

            {!cameraActive ? (
              <div className="captured-preview-container">
                <p>Front photo captured!</p>
                {frontImage && (
                  <img src={frontImage.dataUrl} alt="Front" className="preview-thumb" />
                )}
                <div className="camera-controls">
                  <button className="secondary-btn" onClick={handleSkipSide}>
                    Skip Side Photo
                  </button>
                  <button className="primary-btn" onClick={handleStartSideCapture}>
                    Take Side Photo
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="camera-container">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={() => videoRef.current?.play()}
                  />

                  <div className="body-guide side">
                    <svg viewBox="0 0 150 500" className="silhouette-guide">
                      <ellipse cx="75" cy="40" rx="25" ry="35" fill="none" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                      <line x1="75" y1="75" x2="75" y2="250" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                      <ellipse cx="75" cy="150" rx="30" ry="35" fill="none" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                      <line x1="75" y1="250" x2="70" y2="400" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                      <line x1="75" y1="250" x2="80" y2="400" stroke="#00ff00" strokeWidth="2" strokeDasharray="5,5" />
                    </svg>
                  </div>

                  <div className="pose-indicator">
                    Face left, arms at sides
                  </div>
                </div>

                <div className="camera-controls">
                  <button className="secondary-btn" onClick={handleSkipSide}>
                    Skip
                  </button>
                  <button className="primary-btn" onClick={handleCaptureSide}>
                    Capture Side Photo
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* PROCESSING */}
        {step === STEPS.PROCESSING && (
          <div className="step-content processing">
            <h2>Processing...</h2>
            <div className="spinner"></div>
            <p>Analyzing your body measurements</p>
            <p className="processing-note">This may take a few seconds</p>

            <div className="captured-images">
              {frontImage && (
                <img src={frontImage.dataUrl} alt="Front" className="captured-preview" />
              )}
              {sideImage && (
                <img src={sideImage.dataUrl} alt="Side" className="captured-preview" />
              )}
            </div>
          </div>
        )}

        {/* RESULTS */}
        {step === STEPS.RESULTS && measurements && (
          <div className="step-content results">
            <h2>Your Measurements</h2>

            <div className="results-grid">
              <div className="measurement-section">
                <h3>Upper Body</h3>
                <MeasurementItem label="Shoulder Width" value={measurements.shoulder_width} />
                <MeasurementItem label="Chest Width" value={measurements.chest_width} />
                <MeasurementItem label="Chest Circumference" value={measurements.chest_circumference} />
                <MeasurementItem label="Arm Length" value={measurements.arm_length} />
                <MeasurementItem label="Shirt Length" value={measurements.shirt_length} />
              </div>

              <div className="measurement-section">
                <h3>Mid Body</h3>
                <MeasurementItem label="Waist Width" value={measurements.waist_width} />
                <MeasurementItem label="Waist Circumference" value={measurements.waist} />
                <MeasurementItem label="Hip Width" value={measurements.hip_width} />
                <MeasurementItem label="Hip Circumference" value={measurements.hip} />
              </div>

              <div className="measurement-section">
                <h3>Lower Body</h3>
                <MeasurementItem label="Thigh Width" value={measurements.thigh} />
                <MeasurementItem label="Thigh Circumference" value={measurements.thigh_circumference} />
                <MeasurementItem label="Trouser Length" value={measurements.trouser_length} />
              </div>

              <div className="measurement-section">
                <h3>Other</h3>
                <MeasurementItem label="Neck Width" value={measurements.neck_width} />
                <MeasurementItem label="Neck Circumference" value={measurements.neck} />
              </div>
            </div>

            <div className="accuracy-note">
              <p>Accuracy: ±2-3 cm. For best results, ensure good lighting and form-fitting clothes.</p>
            </div>

            <div className="results-actions">
              <button className="secondary-btn" onClick={handleReset}>
                Measure Again
              </button>
              <button className="primary-btn" onClick={() => {
                const data = JSON.stringify(measurements, null, 2)
                const blob = new Blob([data], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'body-measurements.json'
                a.click()
              }}>
                Export Measurements
              </button>
            </div>
          </div>
        )}
      </main>

      <footer>
        <p>Powered by AI pose estimation and depth analysis</p>
      </footer>
    </div>
  )
}

// Measurement display component
function MeasurementItem({ label, value }) {
  const displayValue = value ? `${value} cm` : '—'
  return (
    <div className="measurement-item">
      <span className="label">{label}</span>
      <span className="value">{displayValue}</span>
    </div>
  )
}

export default App
