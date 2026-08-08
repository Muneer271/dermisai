"use client"

import { useState, useEffect } from "react"
import { GlassCard } from "@/components/glass/GlassCard"
import { TimelineGrid } from "@/components/journey/TimelineGrid"
import { ProgressMetric } from "@/components/journey/ProgressMetric"
import { Loader2, Camera, TrendingUp } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export default function JourneyPage() {
  const [analyses, setAnalyses] = useState<Array<{
    id: number
    image_url: string
    primary_condition: string | null
    severity: string | null
    confidence_score: number | null
    ai_notes: string | null
    created_at: string
  }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalyses()
  }, [])

  const fetchAnalyses = async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from("skin_analyses")
        .select("id, image_url, primary_condition, severity, confidence_score, ai_notes, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
      if (data) setAnalyses(data)
    } catch {
      // Error
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-terracotta animate-spin" />
      </div>
    )
  }

  const entries = analyses.map((a, i) => ({
    id: a.id,
    image_url: a.image_url,
    week_number: analyses.length - i,
    overall_score: a.confidence_score,
    ai_comparison_notes: a.ai_notes,
    created_at: a.created_at,
    primary_condition: a.primary_condition,
    severity: a.severity,
  }))

  const firstAnalysis = analyses[analyses.length - 1]
  const latestAnalysis = analyses[0]

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-3xl text-white">Skin Journey</h1>
        <p className="text-zinc-400 mt-1">{analyses.length} analysis{analyses.length !== 1 ? "es" : ""} recorded</p>
      </div>

      {analyses.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <Camera className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
          <h3 className="font-display text-xl text-white mb-2">No analyses yet</h3>
          <p className="text-zinc-400 mb-6">Start by analyzing your skin. Each analysis becomes a milestone in your journey.</p>
          <a
            href="/analyze/skin"
            className="inline-block px-6 py-3 rounded-xl bg-gradient-to-r from-terracotta to-terracotta-dark text-white font-semibold hover:opacity-90 transition-opacity"
          >
            Analyze Your Skin
          </a>
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div className="lg:col-span-2">
              <GlassCard className="p-5">
                <h3 className="font-display text-lg text-white mb-4">Analysis Timeline</h3>
                <TimelineGrid entries={entries} />
              </GlassCard>
            </div>

            <div className="space-y-4">
              <GlassCard className="p-5">
                <h3 className="font-display text-lg text-white mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  Progress
                </h3>
                {latestAnalysis && firstAnalysis && analyses.length > 1 ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2 border-b border-white/10">
                      <span className="text-sm text-zinc-400">Condition</span>
                      <span className="text-sm text-white capitalize">{latestAnalysis.primary_condition || "N/A"}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/10">
                      <span className="text-sm text-zinc-400">Severity</span>
                      <span className={`text-sm capitalize ${
                        latestAnalysis.severity === "mild" ? "text-emerald-400" :
                        latestAnalysis.severity === "moderate" ? "text-amber-400" :
                        "text-red-400"
                      }`}>{latestAnalysis.severity || "N/A"}</span>
                    </div>
                    <ProgressMetric
                      label="Confidence"
                      currentValue={latestAnalysis.confidence_score || 0}
                      previousValue={firstAnalysis.confidence_score || 0}
                    />
                    <ProgressMetric
                      label="Analyses"
                      currentValue={analyses.length}
                      previousValue={1}
                    />
                  </div>
                ) : (
                  <p className="text-zinc-500 text-sm">Need at least 2 analyses to show progress. Analyze again in 1-2 weeks!</p>
                )}
              </GlassCard>

              {latestAnalysis?.ai_notes && (
                <GlassCard glow="blue" className="p-5">
                  <h3 className="font-display text-lg text-white mb-2">Latest Insight</h3>
                  <p className="text-zinc-300 text-sm">{latestAnalysis.ai_notes}</p>
                </GlassCard>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
