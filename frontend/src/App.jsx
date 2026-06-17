import { useState, useRef, useCallback } from 'react'
import './App.css'

const API_BASE = ''  // proxied by Vite in dev; change to http://localhost:8000 if running separately

export default function App() {
  const [image, setImage] = useState(null)       // preview data URL
  const [imageFile, setImageFile] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef(null)

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, JPEG).')
      return
    }
    setError(null)
    setResult(null)
    setImageFile(file)
    const reader = new FileReader()
    reader.onload = (e) => setImage(e.target.result)
    reader.readAsDataURL(file)
  }, [])

  const onFileChange = (e) => handleFile(e.target.files[0])

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const predict = async () => {
    if (!image) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Prediction failed.')
      }
      setResult(await res.json())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setImage(null)
    setImageFile(null)
    setResult(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <span className="logo-chip">0–9</span>
          <div>
            <h1 className="title">Digit Recognizer</h1>
            <p className="subtitle">Upload a handwritten digit image and get an instant prediction.</p>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="card upload-card">
          {!image ? (
            <div
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
              aria-label="Upload digit image"
            >
              <div className="dropzone-icon">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
              </div>
              <p className="dropzone-label">Drop your image here</p>
              <p className="dropzone-hint">or click to browse — PNG, JPG, JPEG</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                onChange={onFileChange}
                style={{ display: 'none' }}
                aria-hidden="true"
              />
            </div>
          ) : (
            <div className="preview-area">
              <div className="preview-image-wrap">
                <img src={image} alt="Uploaded digit" className="preview-image" />
              </div>
              <div className="preview-meta">
                <span className="file-name">{imageFile?.name}</span>
                <button className="btn-ghost" onClick={reset} aria-label="Remove image">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                  Remove
                </button>
              </div>
              <button
                className="btn-predict"
                onClick={predict}
                disabled={loading}
                aria-busy={loading}
              >
                {loading ? <Spinner /> : 'Recognise digit'}
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {error}
          </div>
        )}

        {result && <ResultPanel result={result} />}
      </main>
    </div>
  )
}

function ResultPanel({ result }) {
  const { digit, confidence, probabilities } = result
  const sorted = [...probabilities].sort((a, b) => b.probability - a.probability)
  const top = sorted[0]

  return (
    <div className="result-section">
      <div className="result-hero">
        <div className="result-digit-wrap">
          <span className="result-digit">{digit}</span>
        </div>
        <div className="result-meta">
          <p className="result-label">Predicted digit</p>
          <div className="confidence-row">
            <span className="confidence-value">{confidence.toFixed(1)}%</span>
            <span className="confidence-label">confidence</span>
          </div>
          <div className="confidence-bar-outer">
            <div
              className="confidence-bar-inner"
              style={{ width: `${confidence}%` }}
              role="progressbar"
              aria-valuenow={confidence}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>
      </div>

      <div className="prob-grid-card">
        <p className="prob-grid-title">All probabilities</p>
        <div className="prob-grid">
          {probabilities.map(({ digit: d, probability }) => (
            <div key={d} className={`prob-cell ${d === top.digit ? 'prob-cell-top' : ''}`}>
              <span className="prob-digit">{d}</span>
              <div className="prob-bar-track">
                <div
                  className="prob-bar-fill"
                  style={{ height: `${Math.max(probability, 0.5)}%` }}
                />
              </div>
              <span className="prob-pct">{probability.toFixed(1)}<span style={{fontSize:'9px'}}>%</span></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Spinner() {
  return (
    <svg className="spinner" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M12 2a10 10 0 0 1 10 10" />
    </svg>
  )
}
