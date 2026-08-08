"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { GlassCard } from "@/components/glass/GlassCard"
import { createClient } from "@/lib/supabase/client"
import {
  Loader2,
  Pencil,
  Check,
  X,
  RefreshCw,
  Sparkles,
  User,
  ArrowRight,
} from "lucide-react"

// SVG icons for ones missing from lucide-react
const MapPinIcon = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
)

const ArrowUpRightIcon = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="7" y1="17" x2="17" y2="7" />
    <polyline points="7 7 17 7 17 17" />
  </svg>
)

const SKIN_GOALS = [
  "Acne Control", "Brightening", "Anti-Aging", "Hydration",
  "Even Skin Tone", "Pore Minimizing", "Oil Control", "Dark Circle Reduction",
]

const HAIR_GOALS = [
  "Hair Growth", "Reduce Frizz", "Scalp Health", "Repair Damage",
  "Add Volume", "Reduce Hairfall", "Deep Conditioning", "Dandruff Control",
]

const INDIAN_CITIES = [
  "Mumbai", "Delhi", "Bangalore", "Chennai", "Hyderabad", "Kolkata",
  "Pune", "Ahmedabad", "Jaipur", "Lucknow", "Surat", "Kochi",
  "Chandigarh", "Bhopal", "Indore", "Nagpur", "Visakhapatnam",
  "Coimbatore", "Patna", "Bhubaneswar",
]

export default function ProfilePage() {
  const [userId, setUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null)
  const [skinAnalysis, setSkinAnalysis] = useState<Record<string, unknown> | null>(null)
  const [hairAnalysis, setHairAnalysis] = useState<Record<string, unknown> | null>(null)
  const [climate, setClimate] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState("")
  const [cityInput, setCityInput] = useState("")
  const [showCities, setShowCities] = useState(false)
  const [newIngredient, setNewIngredient] = useState("")
  const [newAllergy, setNewAllergy] = useState("")
  const [saveStatus, setSaveStatus] = useState<Record<string, "saving" | "saved" | "error" | undefined>>({})
  const debounceRef = useRef<Record<string, NodeJS.Timeout>>({})

  useEffect(() => {
    async function loadData() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      setUserId(user.id)

      const [{ data: profileData }, { data: skinData }, { data: hairData }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("skin_analyses").select("primary_condition, skin_type_detected, confidence_score, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
        supabase.from("hair_analyses").select("hair_type_detected, primary_concerns, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
      ])

      setProfile(profileData)
      setSkinAnalysis(skinData?.[0] || null)
      setHairAnalysis(hairData?.[0] || null)
      setNameInput(profileData?.full_name || "")
      setCityInput(profileData?.city || "")
      setLoading(false)
    }
    loadData()
  }, [])

  useEffect(() => {
    if (profile?.city) fetchClimate(profile.city as string)
  }, [profile?.city])

  const fetchClimate = async (city: string) => {
    try {
      const res = await fetch(`/api/climate?city=${encodeURIComponent(city)}`)
      if (res.ok) {
        const data = await res.json()
        setClimate(data)
      }
    } catch {
      setClimate(null)
    }
  }

  const saveField = useCallback(async (field: string, value: unknown) => {
    if (!userId) return
    setSaveStatus(prev => ({ ...prev, [field]: "saving" }))
    try {
      const supabase = createClient()
      const { error } = await supabase.from("profiles").update({ [field]: value }).eq("id", userId)
      if (error) throw error
      setProfile(prev => prev ? { ...prev, [field]: value } : null)
      setSaveStatus(prev => ({ ...prev, [field]: "saved" }))
      setTimeout(() => setSaveStatus(prev => ({ ...prev, [field]: undefined })), 2000)
    } catch {
      setSaveStatus(prev => ({ ...prev, [field]: "error" }))
    }
  }, [userId])

  const debouncedSave = useCallback((field: string, value: unknown) => {
    if (debounceRef.current[field]) clearTimeout(debounceRef.current[field])
    debounceRef.current[field] = setTimeout(() => saveField(field, value), 500)
  }, [saveField])

  const handleSaveName = async () => {
    if (!userId || !nameInput.trim()) return
    setSaveStatus(prev => ({ ...prev, name: "saving" }))
    try {
      const supabase = createClient()
      const { error } = await supabase.from("profiles").update({ full_name: nameInput.trim() }).eq("id", userId)
      if (error) throw error
      setProfile(prev => prev ? { ...prev, full_name: nameInput.trim() } : null)
      setSaveStatus(prev => ({ ...prev, name: "saved" }))
      setEditingName(false)
      setTimeout(() => setSaveStatus(prev => ({ ...prev, name: undefined })), 2000)
    } catch {
      setSaveStatus(prev => ({ ...prev, name: "error" }))
    }
  }

  const handleSaveCity = async () => {
    if (!userId || !cityInput.trim()) return
    saveField("city", cityInput.trim())
    fetchClimate(cityInput.trim())
    setShowCities(false)
  }

  const toggleGoal = useCallback((type: "skin_goals" | "hair_goals", goal: string) => {
    if (!profile) return
    const current = (profile[type] as string[]) || []
    const exists = current.includes(goal)
    if (!exists && current.length >= 3) return
    const updated = exists ? current.filter(g => g !== goal) : [...current, goal]
    setProfile(prev => prev ? { ...prev, [type]: updated } : null)
    saveField(type, updated)
  }, [profile, saveField])

  const addTag = useCallback((field: string, value: string, current: string[]) => {
    if (!value.trim() || current.includes(value.trim())) return
    const updated = [...current, value.trim()]
    setProfile(prev => prev ? { ...prev, [field]: updated } : null)
    saveField(field, updated)
    if (field === "ingredient_avoid") setNewIngredient("")
    if (field === "known_allergies") setNewAllergy("")
  }, [saveField])

  const removeTag = useCallback((field: string, value: string, current: string[]) => {
    const updated = current.filter(t => t !== value)
    setProfile(prev => prev ? { ...prev, [field]: updated } : null)
    saveField(field, updated)
  }, [saveField])

  const filteredCities = cityInput.length > 0
    ? INDIAN_CITIES.filter(c => c.toLowerCase().includes(cityInput.toLowerCase()))
    : []

  const getStatusIndicator = (field: string) => {
    const status = saveStatus[field]
    if (!status) return null
    if (status === "saving") return <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />
    if (status === "saved") return <span className="text-xs text-emerald-400">Saved</span>
    return <span className="text-xs text-red-400">Failed to save</span>
  }

  const initials = profile?.full_name
    ? (profile.full_name as string).split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "?"

  const daysSinceAnalysis = (date: string) => {
    const diff = Date.now() - new Date(date).getTime()
    return Math.floor(diff / (1000 * 60 * 60 * 24))
  }

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="glass-card p-8 animate-pulse h-40" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <div key={i} className="glass-card p-6 animate-pulse h-80" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <GlassCard hover={false} className="p-8">
          <div className="flex items-center gap-6">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="w-20 h-20 rounded-full bg-charcoal-mid border-2 border-indian-gold/30 flex items-center justify-center text-indian-gold font-display text-2xl font-bold flex-shrink-0"
            >
              {initials}
            </motion.div>
            <div className="flex-1">
              {editingName ? (
                <div className="flex items-center gap-2">
                  <input
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-white text-xl font-display focus:outline-none focus:border-terracotta"
                    autoFocus
                    onKeyDown={e => e.key === "Enter" && handleSaveName()}
                  />
                  <button onClick={handleSaveName} className="p-1.5 rounded-lg bg-terracotta/20 text-terracotta hover:bg-terracotta/30">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => { setEditingName(false); setNameInput(profile?.full_name as string || "") }} className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:bg-white/10">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-3xl text-white">{(profile?.full_name as string) || "Set your name"}</h1>
                  <button onClick={() => setEditingName(true)} className="p-1 rounded hover:bg-white/10 text-zinc-500 hover:text-terracotta transition-colors">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <p className="text-zinc-500 text-sm mt-1">
                {getStatusIndicator("name")}
              </p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* 3 Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* CARD 1 — SKIN PROFILE */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
        >
          <GlassCard hover={false} className="p-5 h-full">
            <h2 className="font-display text-xl text-white mb-5 flex items-center gap-2">
              <svg className="w-5 h-5 text-terracotta" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12 Q12 8 16 12 Q12 16 8 12" />
              </svg>
              Skin Profile
            </h2>

            {/* Skin Type */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-zinc-400">Skin Type</label>
                {getStatusIndicator("skin_type")}
              </div>
              {skinAnalysis?.skin_type_detected ? (
                <div>
                  <span className="px-3 py-1 rounded-full bg-terracotta/20 text-terracotta-light text-sm border border-terracotta/30 capitalize">
                    {skinAnalysis.skin_type_detected as string}
                  </span>
                  <p className="text-[11px] text-zinc-500 mt-1">Set by AI scan</p>
                </div>
              ) : (
                <select
                  value={(profile?.skin_type as string) || ""}
                  onChange={e => saveField("skin_type", e.target.value || null)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-terracotta"
                >
                  <option value="">Select skin type</option>
                  {["oily", "dry", "combination", "normal", "sensitive"].map(t => (
                    <option key={t} value={t} className="bg-charcoal capitalize">{t}</option>
                  ))}
                </select>
              )}
            </div>

            {/* Primary Concern */}
            <div className="mb-5">
              <label className="text-sm text-zinc-400 mb-2 block">Primary Concern</label>
              {skinAnalysis?.primary_condition ? (
                <div>
                  <span className="px-3 py-1 rounded-full bg-sky-blue/20 text-sky-blue-light text-sm border border-sky-blue/30 capitalize">
                    {skinAnalysis.primary_condition as string}
                  </span>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Last analyzed: {daysSinceAnalysis(skinAnalysis.created_at as string)} days ago
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500 text-sm">No scan yet</span>
                  <a href="/analyze/skin" className="text-xs text-terracotta hover:text-terracotta-light flex items-center gap-1">
                    Analyze Now <ArrowUpRightIcon className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            {/* Skin Goals */}
            <div className="mb-5">
              <label className="text-sm text-zinc-400 mb-2 block">Skin Goals</label>
              <div className="flex flex-wrap gap-1.5">
                {SKIN_GOALS.map(goal => {
                  const selected = ((profile?.skin_goals as string[]) || []).includes(goal)
                  return (
                    <motion.button
                      key={goal}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => toggleGoal("skin_goals", goal)}
                      className={`px-2.5 py-1 rounded-full text-xs transition-all ${
                        selected
                          ? "bg-terracotta text-white"
                          : "bg-transparent border border-white/20 text-zinc-400 hover:border-white/40"
                      }`}
                    >
                      {goal}
                    </motion.button>
                  )
                })}
              </div>
            </div>

            {/* Ingredients to Avoid */}
            <div>
              <label className="text-sm text-zinc-400 mb-2 block">Avoid These Ingredients</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {((profile?.ingredient_avoid as string[]) || []).map(tag => (
                  <span key={tag} className="px-2.5 py-1 rounded-full text-xs bg-red-500/10 border border-red-500/30 text-red-300 flex items-center gap-1">
                    {tag}
                    <button onClick={() => removeTag("ingredient_avoid", tag, profile?.ingredient_avoid as string[] || [])}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                value={newIngredient}
                onChange={e => setNewIngredient(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag("ingredient_avoid", newIngredient, profile?.ingredient_avoid as string[] || []) } }}
                placeholder="Type and press Enter"
                className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-red-500/50"
              />
            </div>
          </GlassCard>
        </motion.div>

        {/* CARD 2 — HAIR PROFILE */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <GlassCard hover={false} className="p-5 h-full">
            <h2 className="font-display text-xl text-white mb-5 flex items-center gap-2">
              <svg className="w-5 h-5 text-sky-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 20 Q6 12 12 8 Q18 12 18 20" />
                <path d="M9 20 Q9 14 12 11 Q15 14 15 20" />
              </svg>
              Hair Profile
            </h2>

            {/* Hair Type */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-zinc-400">Hair Type</label>
                {getStatusIndicator("hair_type")}
              </div>
              {hairAnalysis?.hair_type_detected ? (
                <div>
                  <span className="px-3 py-1 rounded-full bg-sky-blue/20 text-sky-blue-light text-sm border border-sky-blue/30 capitalize">
                    {hairAnalysis.hair_type_detected as string}
                  </span>
                  <p className="text-[11px] text-zinc-500 mt-1">Set by AI scan</p>
                </div>
              ) : (
                <select
                  value={(profile?.hair_type as string) || ""}
                  onChange={e => saveField("hair_type", e.target.value || null)}
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-sky-blue"
                >
                  <option value="">Select hair type</option>
                  {["straight", "wavy", "curly", "coily"].map(t => (
                    <option key={t} value={t} className="bg-charcoal capitalize">{t}</option>
                  ))}
                </select>
              )}
            </div>

            {/* Primary Hair Concern */}
            <div className="mb-5">
              <label className="text-sm text-zinc-400 mb-2 block">Hair Concern</label>
              {hairAnalysis?.primary_concerns && (hairAnalysis.primary_concerns as string[]).length > 0 ? (
                <div>
                  <span className="px-3 py-1 rounded-full bg-sky-blue/20 text-sky-blue-light text-sm border border-sky-blue/30 capitalize">
                    {(hairAnalysis.primary_concerns as string[])[0]}
                  </span>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Last analyzed: {daysSinceAnalysis(hairAnalysis.created_at as string)} days ago
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500 text-sm">No hair scan yet</span>
                  <a href="/analyze/hair" className="text-xs text-sky-blue hover:text-sky-blue-light flex items-center gap-1">
                    Analyze Hair <ArrowUpRightIcon className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>

            {/* Hair Goals */}
            <div className="mb-5">
              <label className="text-sm text-zinc-400 mb-2 block">Hair Goals</label>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_GOALS.map(goal => {
                  const selected = ((profile?.hair_goals as string[]) || []).includes(goal)
                  return (
                    <motion.button
                      key={goal}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => toggleGoal("hair_goals", goal)}
                      className={`px-2.5 py-1 rounded-full text-xs transition-all ${
                        selected
                          ? "bg-sky-blue text-white"
                          : "bg-transparent border border-white/20 text-zinc-400 hover:border-white/40"
                      }`}
                    >
                      {goal}
                    </motion.button>
                  )
                })}
              </div>
            </div>

            {/* Known Allergies */}
            <div>
              <label className="text-sm text-zinc-400 mb-2 block">Known Allergies</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {((profile?.known_allergies as string[]) || []).map(tag => (
                  <span key={tag} className="px-2.5 py-1 rounded-full text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1">
                    {tag}
                    <button onClick={() => removeTag("known_allergies", tag, profile?.known_allergies as string[] || [])}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                value={newAllergy}
                onChange={e => setNewAllergy(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag("known_allergies", newAllergy, profile?.known_allergies as string[] || []) } }}
                placeholder="Type and press Enter"
                className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </GlassCard>
        </motion.div>

        {/* CARD 3 — LOCATION & PREFERENCES */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          <GlassCard hover={false} className="p-5 h-full">
            <h2 className="font-display text-xl text-white mb-5 flex items-center gap-2">
              <MapPinIcon className="w-5 h-5 text-indian-gold" />
              Location & Climate
            </h2>

            {/* City */}
            <div className="mb-5 relative">
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm text-zinc-400">Your City</label>
                {getStatusIndicator("city")}
              </div>
              <p className="text-[11px] text-zinc-500 mb-2">Used for climate-smart routine adjustments</p>
              <div className="relative">
                <MapPinIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  value={cityInput}
                  onChange={e => { setCityInput(e.target.value); setShowCities(true); debouncedSave("city", e.target.value) }}
                  onFocus={() => setShowCities(true)}
                  onBlur={() => setTimeout(() => setShowCities(false), 200)}
                  placeholder="Search city..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-indian-gold/50"
                />
              </div>
              <AnimatePresence>
                {showCities && filteredCities.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute z-10 w-full mt-1 bg-charcoal-mid border border-white/10 rounded-lg shadow-xl max-h-40 overflow-y-auto"
                  >
                    {filteredCities.map(city => (
                      <button
                        key={city}
                        onMouseDown={() => { setCityInput(city); handleSaveCity() }}
                        className="w-full px-3 py-2 text-left text-sm text-zinc-300 hover:bg-white/10 transition-colors"
                      >
                        {city}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Climate Preview */}
              {(profile?.city as string) && (
                <div className="mt-3 p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-zinc-400">Climate Preview</span>
                    <button onClick={() => fetchClimate((profile?.city as string) ?? "")} className="p-1 rounded hover:bg-white/10">
                      <RefreshCw className="w-3 h-3 text-zinc-500" />
                    </button>
                  </div>
                  {climate ? (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-zinc-500">Temp</span>
                        <span className="text-white">{(climate.temperature as number) || "—"}°C</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-zinc-500">Humidity</span>
                        <span className="text-white">{(climate.humidity as number) || "—"}%</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-zinc-500">UV</span>
                        <span className={((climate.uv_index as number) || 0) > 6 ? "text-red-400" : "text-emerald-400"}>
                          {(climate.uv_index as number) || "—"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-zinc-500">AQI</span>
                        <span className={((climate.aqi as number) || 0) > 150 ? "text-red-400" : "text-emerald-400"}>
                          {(climate.aqi as number) || "—"}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">Climate data unavailable</p>
                  )}
                </div>
              )}
            </div>

            {/* Subscription Status */}
            <div>
              <label className="text-sm text-zinc-400 mb-2 block">Plan</label>
              {profile?.subscription_tier === "premium" ? (
                <div className="p-3 rounded-lg bg-indian-gold/10 border border-indian-gold/20">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indian-gold" />
                    <span className="text-sm font-semibold text-indian-gold">Premium</span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">All features unlocked</p>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs bg-zinc-700 text-zinc-300">Free Plan</span>
                  </div>
                  <a href="/pricing" className="text-xs text-indian-gold hover:text-indian-gold-light mt-2 inline-block flex items-center gap-1">
                    Upgrade to Premium <ArrowUpRightIcon className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  )
}
