"use client"

import { useState, useEffect } from "react"
import { GlassCard } from "@/components/glass/GlassCard"
import { RoutineCard } from "@/components/routine/RoutineCard"
import { StepTimeline } from "@/components/routine/StepTimeline"
import { Loader2, RefreshCw, AlertTriangle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export default function RoutinePage() {
  const [routines, setRoutines] = useState<Array<{
    id: number
    routine_type: string
    steps: Array<{ order: number; product_name: string; instruction: string; amount?: string; wait_time?: string; notes?: string }>
    is_active: boolean
    created_at: string
    climate_data: Record<string, unknown> | null
  }>>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [hasAnalysis, setHasAnalysis] = useState(false)

  useEffect(() => {
    checkAnalysis()
    fetchRoutines()
  }, [])

  const checkAnalysis = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { count } = await supabase
      .from("skin_analyses")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
    setHasAnalysis((count || 0) > 0)
  }

  const fetchRoutines = async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from("routines")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
      if (data) setRoutines(data)
    } catch {
      // Error
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const res = await fetch("/api/routine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to generate")
      }

      const data = await res.json()
      setRoutines(data.routines || [])
      setHasAnalysis(true)
    } catch (err) {
      console.error(err)
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-terracotta animate-spin" />
      </div>
    )
  }

  if (!hasAnalysis && routines.length === 0) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <GlassCard className="p-12 text-center">
          <AlertTriangle className="w-16 h-16 text-amber-400 mx-auto mb-4" />
          <h2 className="font-display text-2xl text-white mb-2">No Skin Analysis Found</h2>
          <p className="text-zinc-400 mb-6 max-w-md mx-auto">
            We need to analyze your skin first to create a personalized routine. Upload a selfie and our AI will assess your skin condition.
          </p>
          <a
            href="/analyze/skin"
            className="inline-block px-8 py-3 rounded-xl bg-gradient-to-r from-terracotta to-terracotta-dark text-white font-semibold hover:opacity-90 transition-opacity"
          >
            Analyze Your Skin
          </a>
        </GlassCard>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl text-white">Your Routines</h1>
          <p className="text-zinc-400 mt-1">Personalized skincare routines based on your analysis</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-terracotta/20 text-terracotta-light hover:bg-terracotta/30 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={generating ? "w-4 h-4 animate-spin" : "w-4 h-4"} />
          {routines.length > 0 ? "Regenerate" : "Generate Routine"}
        </button>
      </div>

      {routines.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <p className="text-zinc-400 mb-4">No routines yet. Click below to generate one based on your skin analysis.</p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-terracotta to-terracotta-dark text-white font-semibold disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate My Routine"}
          </button>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {routines.map((routine) => (
            <div key={routine.id}>
              <RoutineCard routine={routine} />
              {routine.steps.length > 0 && (
                <div className="mt-4">
                  <StepTimeline steps={routine.steps} />
                </div>
              )}
              {routine.climate_data && (
                <GlassCard className="p-4 mt-3 border-sky-blue/20">
                  <h4 className="text-sm font-semibold text-sky-blue-light mb-2">Climate Adjustments</h4>
                  <div className="space-y-1">
                    {(routine.climate_data.routine_warnings as Array<{ message: string }> || []).map((w, i) => (
                      <p key={i} className="text-xs text-zinc-400 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-blue" />
                        {w.message}
                      </p>
                    ))}
                  </div>
                </GlassCard>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
