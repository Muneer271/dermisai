'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Loader2, AlertTriangle, Scan, RefreshCw } from 'lucide-react'

interface IngredientVerdict {
  ingredient: string
  verdict: 'safe' | 'caution' | 'avoid' | 'unknown'
  reason: string
  safety_score: number | null
}

export default function IngredientScanner() {
  const [image, setImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [status, setStatus] = useState<string>('Ready to scan')
  const [extractedText, setExtractedText] = useState<string | null>(null)
  const [results, setResults] = useState<IngredientVerdict[] | null>(null)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImage(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
      setExtractedText(null)
      setResults(null)
      setStatus('Image loaded - ready to scan')
    }
  }

  const processImage = async () => {
    if (!imagePreview || !image) return

    setLoading(true)
    setStatus('Processing image...')
    setResults(null)

    try {
      const base64 = imagePreview.split(',')[1]
      const supabase = createClient()
      
      const res = await fetch('/api/scanner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'photo',
          imageBase64: base64,
        }),
      })

      const data = await res.json()

      if (data.error) {
        setStatus(data.error)
        return
      }

      setResults(data.verdicts)
      setExtractedText(data.extractedIngredients)
      setStatus(`Found ${data.verdicts.length} ingredients`)
    } catch (err) {
      setStatus('OCR failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const resetScanner = () => {
    setImage(null)
    setImagePreview(null)
    setExtractedText(null)
    setResults(null)
    setStatus('Ready to scan')
  }

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'safe': return '#22C55E'
      case 'caution': return '#F59E0B'
      case 'avoid': return '#EF4444'
      default: return '#6B7280'
    }
  }

  const getVerdictBg = (verdict: string) => {
    switch (verdict) {
      case 'safe': return 'rgba(34, 197, 94, 0.1)'
      case 'caution': return 'rgba(245, 158, 11, 0.1)'
      case 'avoid': return 'rgba(239, 68, 68, 0.1)'
      default: return 'rgba(107, 114, 128, 0.1)'
    }
  }

  const safeCount = results?.filter(r => r.verdict === 'safe').length || 0
  const cautionCount = results?.filter(r => r.verdict === 'caution').length || 0
  const avoidCount = results?.filter(r => r.verdict === 'avoid').length || 0

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '24px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 600, color: '#F5ECD7', marginBottom: '8px' }}>
          Ingredient Scanner
        </h1>
        <p style={{ color: '#9CA3AF', fontSize: '14px' }}>
          Upload a product label image to extract and analyze ingredient information
        </p>
      </div>

      <div style={{ 
        background: 'rgba(255,255,255,0.05)', 
        border: '1px solid rgba(255,255,255,0.1)', 
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px'
      }}>
        <h2 style={{ color: '#F5ECD7', fontSize: '18px', fontWeight: 500, marginBottom: '16px' }}>
          Scan Product Label
        </h2>

        {!imagePreview ? (
          <div
            style={{
              border: '2px dashed rgba(255,255,255,0.3)',
              borderRadius: '12px',
              padding: '32px',
              textAlign: 'center',
              cursor: 'pointer',
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <Scan style={{ width: 48, height: 48, color: '#C4622D', margin: '0 auto 16px' }} />
            <p style={{ color: '#D1D5DB', marginBottom: '8px' }}>Click to upload a product image</p>
            <p style={{ color: '#6B7280', fontSize: '12px' }}>Supports JPG, PNG, WEBP</p>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              style={{ display: 'none' }}
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ position: 'relative' }}>
              <img
                src={imagePreview}
                alt="Preview"
                style={{ maxHeight: '256px', margin: '0 auto', borderRadius: '8px', objectFit: 'contain' }}
              />
              <button
                onClick={resetScanner}
                style={{
                  position: 'absolute',
                  top: '8px',
                  right: '8px',
                  background: 'rgba(239,68,68,0.9)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '4px 8px',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Remove
              </button>
            </div>

            {results ? (
              <div style={{ padding: '16px', background: 'rgba(0,0,0,0.3)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '24px', fontWeight: 600, color: '#22C55E' }}>{safeCount}</p>
                    <p style={{ fontSize: '11px', color: '#9CA3AF' }}>Safe</p>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '24px', fontWeight: 600, color: '#F59E0B' }}>{cautionCount}</p>
                    <p style={{ fontSize: '11px', color: '#9CA3AF' }}>Caution</p>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: '24px', fontWeight: 600, color: '#EF4444' }}>{avoidCount}</p>
                    <p style={{ fontSize: '11px', color: '#9CA3AF' }}>Avoid</p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {results.map((item, i) => (
                    <div key={i} style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      background: getVerdictBg(item.verdict),
                      borderLeft: `3px solid ${getVerdictColor(item.verdict)}`,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#F5ECD7', fontWeight: 500, fontSize: '14px' }}>
                          {item.ingredient}
                        </span>
                        <span style={{ color: getVerdictColor(item.verdict), fontSize: '12px', textTransform: 'uppercase' }}>
                          {item.verdict}
                        </span>
                      </div>
                      <p style={{ color: '#9CA3AF', fontSize: '12px', marginTop: '4px' }}>{item.reason}</p>
                    </div>
                  ))}
                </div>

                <button
                  onClick={resetScanner}
                  style={{
                    marginTop: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(196, 98, 45, 0.2)',
                    border: '1px solid rgba(196, 98, 45, 0.3)',
                    borderRadius: '8px',
                    color: '#C4622D',
                    cursor: 'pointer',
                  }}
                >
                  <RefreshCw style={{ width: 16, height: 16 }} />
                  Scan Another Product
                </button>
              </div>
            ) : (
              <button
                onClick={processImage}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: loading ? 'rgba(196, 98, 45, 0.5)' : 'linear-gradient(135deg, #C4622D, #8B4513)',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 style={{ width: 18, height: 18, animation: 'spin 1s linear infinite' }} />
                    {status}
                  </>
                ) : (
                  <>
                    <Scan style={{ width: 18, height: 18 }} />
                    Analyze Ingredients
                  </>
                )}
              </button>
            )}

            {status !== 'Image loaded - ready to scan' && status !== 'Ready to scan' && !results && (
              <p style={{ color: '#9CA3AF', fontSize: '12px', textAlign: 'center', marginTop: '8px' }}>
                {status}
              </p>
            )}
          </div>
        )}
      </div>

      <div style={{ 
        background: 'rgba(245, 158, 11, 0.1)', 
        border: '1px solid rgba(245, 158, 11, 0.2)', 
        borderRadius: '8px',
        padding: '12px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '8px',
        marginBottom: '24px'
      }}>
        <AlertTriangle style={{ width: 16, height: 16, color: '#F59E0B', flexShrink: 0, marginTop: 2 }} />
        <p style={{ fontSize: '12px', color: '#D97706' }}>
          AI-powered analysis is for informational purposes only. Always patch test new products and consult a dermatologist for skin concerns.
        </p>
      </div>

      <div style={{ textAlign: 'center' }}>
        <Link href="/dashboard" style={{ color: '#C4622D', fontSize: '13px', textDecoration: 'underline' }}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}