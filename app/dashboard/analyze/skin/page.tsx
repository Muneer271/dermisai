"use client"

import { useState, useCallback, useEffect } from "react"
import { motion } from "framer-motion"
import { GlassCard } from "@/components/glass/GlassCard"
import { PhotoUploader } from "@/components/analysis/PhotoUploader"
import { AnalysisResults } from "@/components/analysis/AnalysisResults"
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { SkinAnalysisResult } from "@/lib/supabase/types"

// In-memory cache: hash -> result
const analysisCache = new Map<string, SkinAnalysisResult>()

// Fetch with timeout
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 120000
): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timeout)
  }
}

function imageHash(base64: string): string {
  return `${base64.length}-${base64.slice(-50)}`
}

export default function SkinAnalysisPage() {
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisStep, setAnalysisStep] = useState(0)
  const [result, setResult] = useState<SkinAnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const analysisSteps = [
    "Compressing image...",
    "Analyzing skin patterns...",
    "Almost there, finalizing...",
    "Still working, please wait...",
    "This is taking a bit longer than usual..."
  ]

  useEffect(() => {
    async function getUser() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) setUserId(user.id)
    }
    getUser()
  }, [])

  const handleImageUpload = useCallback((base64: string) => {
    setImageBase64(base64)
    setResult(null)
    setError(null)
  }, [])

  const runAnalysis = useCallback(async (base64: string, attempt = 0) => {
    setAnalyzing(true)
    setAnalysisStep(0)
    setError(null)

    // Check cache
    const hash = imageHash(base64)
    const cached = analysisCache.get(hash)
    if (cached && attempt === 0) {
      setResult(cached)
      setAnalyzing(false)
      return
    }

    // Animate progress steps
    const stepTimer = setInterval(() => {
      setAnalysisStep(prev => Math.min(prev + 1, analysisSteps.length - 1))
    }, 7000)

    try {
      if (!userId) throw new Error("Please log in to analyze your skin")

      const res = await fetchWithTimeout("/api/analyze/skin", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest"
        },
        body: JSON.stringify({ imageBase64: base64, userId }),
      })

      if (res.status === 504) {
        throw new Error("timeout")
      }

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Analysis failed")
      }

      const data = await res.json()
      analysisCache.set(hash, data.analysis)
      setResult(data.analysis)
    } catch (err: any) {
      const msg = err.message || "Something went wrong"
      const isTimeout = msg === "timeout" || msg.includes("abort") || msg.includes("AbortError")

      // Auto-retry once with backoff (total attempts max 2)
      if (isTimeout && attempt < 1) {
        clearInterval(stepTimer)
        setAnalysisStep(0)
        // Show optimistic message
        setError("Still working, retrying for better results...")
        await new Promise(r => setTimeout(r, 2000))
        await runAnalysis(base64, attempt + 1)
        return
      }

      setError(isTimeout
        ? "Analysis is taking longer than expected — tap retry"
        : msg
      )
    } finally {
      clearInterval(stepTimer)
      setAnalyzing(false)
      setAnalysisStep(0)
    }
  }, [userId])

  const handleAnalyze = useCallback(() => {
    if (imageBase64) runAnalysis(imageBase64)
  }, [imageBase64, runAnalysis])

  const handleRetry = useCallback(() => {
    if (imageBase64) runAnalysis(imageBase64)
  }, [imageBase64, runAnalysis])

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-3xl text-white">Skin Analysis</h1>
        <p className="text-zinc-400 mt-1">Upload a clear photo of your face for AI-powered analysis</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard className="p-5">
          <h3 className="font-display text-lg text-white mb-4">Upload Photo</h3>
          <PhotoUploader onUpload={handleImageUpload} />

          {imageBase64 && (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={handleAnalyze}
              disabled={analyzing}
              className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-terracotta to-terracotta-dark text-white font-semibold disabled:opacity-50 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {analysisSteps[analysisStep]}
                </>
              ) : (
                "Analyze Skin"
              )}
            </motion.button>
          )}

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-3 flex items-center gap-2"
            >
              <p className="flex-1 text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</p>
              <button
                onClick={handleRetry}
                className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </GlassCard>

        <div>
          {result ? (
            <AnalysisResults result={result} />
          ) : analyzing ? (
            // Loading skeleton — shows immediately while analyzing
            <div className="space-y-4">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex min-w-[120px] flex-1"
                  >
                    <GlassCard hover={false} className="p-3 w-full min-h-[110px] animate-pulse">
                      <div className="w-5 h-5 rounded bg-white/10 mb-3" />
                      <div className="h-2 w-16 rounded bg-white/5 mb-2" />
                      <div className="h-4 w-20 rounded bg-white/10" />
                    </GlassCard>
                  </motion.div>
                ))}
              </div>
              <GlassCard hover={false} className="p-6 animate-pulse">
                <div className="h-5 w-32 rounded bg-white/10 mb-3" />
                <div className="h-3 w-full rounded bg-white/5 mb-2" />
                <div className="h-3 w-3/4 rounded bg-white/5" />
              </GlassCard>
            </div>
          ) : (
            <GlassCard className="p-5 flex flex-col items-center justify-center h-full min-h-[300px]">
              <AlertTriangle className="w-12 h-12 text-zinc-600 mb-3" />
              <p className="text-zinc-500 text-center">
                Results will appear here after analysis
              </p>
            </GlassCard>
          )}
        </div>
      </div>

      <GlassCard className="p-5 mt-6 border-terracotta/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-terracotta flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-semibold text-terracotta-light">Medical Disclaimer</h4>
            <p className="text-xs text-zinc-400 mt-1">
              This analysis is powered by AI and is for informational purposes only. It does not constitute
              medical advice or diagnosis. Always consult a qualified dermatologist for skin concerns.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  )
}
