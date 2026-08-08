"use client"

import { useState, useEffect } from "react"
import { GlassCard } from "@/components/glass/GlassCard"
import { GlowCoinsWidget } from "@/components/shared/GlowCoinsWidget"
import { ClimateWidget } from "@/components/shared/ClimateWidget"
import { SkinScoreRing } from "@/components/analysis/SkinScoreRing"
import { RoutineCard } from "@/components/routine/RoutineCard"
import { ProductCard } from "@/components/products/ProductCard"
import { motion } from "framer-motion"
import { Zap, TrendingUp, CalendarDays as Calendar, Loader2, Camera } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { AnalysisImage } from "@/components/analysis/AnalysisImage"

interface ClimateData {
  city: string
  temperature: number
  humidity: number
  uv_index: number
  aqi: number
  condition: string
  routine_warnings: Array<{ type: string; message: string; severity: string }>
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<any | null>(null)
  const [latestAnalysis, setLatestAnalysis] = useState<any | null>(null)
  const [activeRoutines, setActiveRoutines] = useState<Array<{ id: number; routine_type: string; steps: Array<{ order: number; product_name: string; instruction: string; amount?: string; wait_time?: string; notes?: string }>; is_active: boolean; created_at: string }>>([])
  const [recommendations, setRecommendations] = useState<Array<{ id: number; name: string; brand: string | null; price: number | null; currency: string; concerns: string[] | null; image_url: string | null; rating: number | null; is_indian_brand: boolean; is_budget_alternative: boolean }>>([])
  const [loading, setLoading] = useState(true)
  const [timeOfDay, setTimeOfDay] = useState("Morning")
  const [climateData, setClimateData] = useState<ClimateData | null>(null)
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    const h = new Date().getHours()
    setTimeOfDay(h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening")
  }, [])

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setLoading(false)
          return
        }

        const [{ data: profileData }, { data: analysisData }, { data: routinesData }, { data: productsData }] =
          await Promise.all([
            supabase.from("profiles").select("*").eq("id", user.id).single(),
            supabase.from("skin_analyses").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
            supabase.from("routines").select("*").eq("user_id", user.id).eq("is_active", true).limit(2),
            supabase.from("products").select("*").limit(4),
          ])

        setProfile(profileData)
        setLatestAnalysis(analysisData?.[0] || null)
        setActiveRoutines((routinesData || []) as typeof activeRoutines)
        setRecommendations((productsData || []) as typeof recommendations)

        // Calculate streak from actual activity
        const { data: allAnalyses } = await supabase
          .from("skin_analyses")
          .select("created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })

        if (allAnalyses && allAnalyses.length > 0) {
          let currentStreak = 1
          const now = new Date()
          for (let i = 0; i < allAnalyses.length - 1; i++) {
            const curr = new Date(allAnalyses[i].created_at as string)
            const prev = new Date(allAnalyses[i + 1].created_at as string)
            const diffDays = Math.floor((now.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24))
            if (diffDays <= 1) {
              currentStreak++
            } else {
              break
            }
          }
          setStreak(currentStreak)
        }

        // Fetch real climate data
        const city = (profileData?.city as string) || "Mumbai"
        try {
          const res = await fetch(`/api/climate?city=${encodeURIComponent(city)}`)
          if (res.ok) {
            const data = await res.json()
            if (!data.error) {
              setClimateData({
                city,
                temperature: data.temperature || 28,
                humidity: data.humidity || 60,
                uv_index: data.uv_index || 5,
                aqi: data.aqi || 50,
                condition: data.condition || "clear",
                routine_warnings: data.routine_warnings || [],
              })
            }
          }
        } catch (err) {
          console.error("Climate fetch failed:", err)
          // Fallback climate data
          setClimateData({
            city,
            temperature: 28,
            humidity: 60,
            uv_index: 5,
            aqi: 50,
            condition: "clear",
            routine_warnings: [],
          })
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const skinScore = latestAnalysis?.confidence_score
    ? Math.min(Math.round(latestAnalysis.confidence_score as number), 100)
    : 0

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-terracotta animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-3xl text-white">
          Good {timeOfDay}
          {profile?.full_name ? `, ${(profile.full_name as string).split(" ")[0]}` : ""}
        </h1>
        <p className="text-zinc-400 mt-1">Your personalized skin health dashboard</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          <GlassCard className="p-5">
            <h3 className="font-display text-lg text-white mb-4">Your Profile</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-zinc-400">Skin Type</span>
                <span className="text-sm text-white capitalize">{(profile?.skin_type as string) || "Not set"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-zinc-400">Hair Type</span>
                <span className="text-sm text-white capitalize">{(profile?.hair_type as string) || "Not set"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-zinc-400">City</span>
                <span className="text-sm text-white">{(profile?.city as string) || "Not set"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-zinc-400">Plan</span>
                <span className="text-sm text-indian-gold capitalize">{(profile?.subscription_tier as string) || "free"}</span>
              </div>
            </div>
            {!(profile?.skin_type) && !(profile?.city) && (
              <a
                href="/analyze/skin"
                className="mt-4 block text-center text-sm text-terracotta-light hover:text-terracotta transition-colors"
              >
                Complete your profile → Analyze your skin
              </a>
            )}
          </GlassCard>

          <GlassCard className="p-5 flex flex-col items-center">
            <h3 className="font-display text-lg text-white mb-3">Skin Score</h3>
            <SkinScoreRing score={skinScore} size={140} />
            <div className="flex items-center gap-2 mt-3 text-sm text-zinc-400">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <span>Based on latest analysis</span>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-terracotta" />
              <h3 className="font-display text-lg text-white">Streak</h3>
            </div>
            <p className="font-display text-4xl text-terracotta-light">{streak} days</p>
            <p className="text-xs text-zinc-400 mt-1">Keep it up! Analyze skin to maintain.</p>
          </GlassCard>
        </div>

        {/* Center Column */}
        <div className="space-y-6">
          <GlassCard className="p-5">
            <h3 className="font-display text-lg text-white mb-3 flex justify-between items-center">
              Latest Analysis
              {!!latestAnalysis?.image_url && (
                <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10">
                  <AnalysisImage 
                    src={latestAnalysis.image_url as string} 
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </h3>
            {latestAnalysis ? (
              <div className="space-y-4">
                <div className="relative aspect-video rounded-xl overflow-hidden bg-white/5 mb-4 group">
                  <AnalysisImage 
                    src={latestAnalysis.image_url as string} 
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-3 left-3">
                    <span className="px-2 py-1 rounded-md bg-terracotta/80 text-[10px] font-bold text-white uppercase tracking-wider">
                      {(latestAnalysis.severity as string) || "Analysis"}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-zinc-400">Condition</span>
                  <span className="text-sm text-white capitalize">
                    {(latestAnalysis.primary_condition as string) || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-zinc-400">Severity</span>
                  <span className="text-sm text-white capitalize">
                    {(latestAnalysis.severity as string) || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-zinc-400">Date</span>
                  <span className="text-sm text-white">
                    {new Date(latestAnalysis.created_at as string).toLocaleDateString()}
                  </span>
                </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-zinc-500">No analyses yet. Try analyzing your skin!</p>
            )}
          </GlassCard>

          {activeRoutines.length > 0 && (
            <div>
              <h3 className="font-display text-lg text-white mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-blue-light" />
                Active Routines
              </h3>
              {activeRoutines.map((routine) => (
                <RoutineCard key={routine.id as number} routine={routine} className="mb-3" />
              ))}
            </div>
          )}

          {climateData && <ClimateWidget data={climateData} />}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <GlowCoinsWidget balance={(profile?.glow_coins as number) || 0} />

          <div>
            <h3 className="font-display text-lg text-white mb-3">Recommended for You</h3>
            <div className="grid grid-cols-2 gap-3">
              {recommendations.map((product) => (
                <ProductCard key={product.id as number} product={product} className="p-3" />
              ))}
            </div>
          </div>

          <GlassCard className="p-5">
            <h3 className="font-display text-lg text-white mb-2">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              <motion.a
                href="/analyze/skin"
                whileHover={{ scale: 1.02 }}
                className="p-3 rounded-xl bg-gradient-to-br from-terracotta/20 to-terracotta-dark/10 border border-terracotta/20 text-center"
              >
                <p className="text-sm font-semibold text-terracotta-light">Analyze Skin</p>
              </motion.a>
              <motion.a
                href="/analyze/hair"
                whileHover={{ scale: 1.02 }}
                className="p-3 rounded-xl bg-gradient-to-br from-sky-blue/20 to-sky-blue-dark/10 border border-sky-blue/20 text-center"
              >
                <p className="text-sm font-semibold text-sky-blue-light">Analyze Hair</p>
              </motion.a>
              <motion.a
                href="/scanner"
                whileHover={{ scale: 1.02 }}
                className="p-3 rounded-xl bg-gradient-to-br from-indian-gold/20 to-indian-gold-dark/10 border border-indian-gold/20 text-center"
              >
                <p className="text-sm font-semibold text-indian-gold">Scan Ingredients</p>
              </motion.a>
              <motion.a
                href="/chat"
                whileHover={{ scale: 1.02 }}
                className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-700/10 border border-purple-500/20 text-center"
              >
                <p className="text-sm font-semibold text-purple-300">Ask AI</p>
              </motion.a>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}
