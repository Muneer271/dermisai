"use client"

import { motion } from "framer-motion"
import { GlassCard } from "@/components/glass/GlassCard"
import { AlertTriangle, CheckCircle2, TrendingUp, Droplets, Sun, Shield } from "lucide-react"
import type { SkinAnalysisResult } from "@/lib/supabase/types"

interface AnalysisResultsProps {
  result: SkinAnalysisResult
  climateContext?: { humidity?: number; uv_index?: number; aqi?: number }
}

const severityColors = {
  mild: "text-emerald-400",
  moderate: "text-amber-400",
  severe: "text-red-400",
}

const severityBgColors = {
  mild: "bg-emerald-400",
  moderate: "bg-amber-400",
  severe: "bg-red-400",
}

export function AnalysisResults({ result }: AnalysisResultsProps) {
  const cards = [
    {
      title: "Primary Condition",
      value: result.primaryCondition ?? "Detecting...",
      icon: <TrendingUp className="w-5 h-5" />,
      delay: 0,
    },
    {
      title: "Severity",
      value: result.severity ?? "Detecting...",
      icon: <AlertTriangle className="w-5 h-5" />,
      delay: 0.1,
      color: severityColors[result.severity as keyof typeof severityColors],
    },
    {
      title: "Skin Type",
      value: result.skinType ?? "Detecting...",
      icon: <Droplets className="w-5 h-5" />,
      delay: 0.2,
    },
    {
      title: "Confidence",
      value: result.confidence ? `${result.confidence}%` : "Detecting...",
      icon: <Shield className="w-5 h-5" />,
      delay: 0.3,
    },
    {
      title: "Fitzpatrick",
      value: result.fitzpatrickScale ?? "Detecting...",
      icon: <Sun className="w-5 h-5" />,
      delay: 0.4,
    },
    {
      title: "Location",
      value: result.location ?? "Detecting...",
      icon: <Sun className="w-5 h-5" />,
      delay: 0.5,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Analysis Summary - Prominent Header Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <GlassCard glow="blue" hover={false} className="p-6 border-b-none rounded-b-none">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl text-white">Analysis Summary</h2>
              <p className="text-blue-300/60 text-xs uppercase tracking-widest font-semibold">Primary Condition: {result.primaryCondition}</p>
            </div>
          </div>
          <p className="text-white/90 text-lg leading-relaxed font-light">
            {result.analysisSummary ?? "AI is synthesizing your results..."}
          </p>
        </GlassCard>
        <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      </motion.div>

      {/* Metric Cards - Skin Type, Severity, Confidence, etc. */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin md:flex-nowrap">
        {cards.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.4 }}
            className="flex min-w-[130px] flex-1"
          >
            <GlassCard
              hover={true}
              className="flex flex-col justify-between p-4 w-full min-h-[120px] transition-all hover:border-white/20"
            >
              <div className="text-terracotta flex-shrink-0">
                {card.icon}
              </div>
              <div>
                <p className="text-white/40 text-[10px] uppercase tracking-[0.05em] mb-1">
                  {card.title}
                </p>
                <p className={`font-display text-[15px] leading-tight ${card.color || "text-white"}`}>
                  {card.value}
                </p>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* Diagnosis & Recommendations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Differential Diagnosis */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <GlassCard glow="purple" hover={false} className="p-6 h-full">
            <h3 className="font-display text-xl mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-purple-400" />
              Differential Diagnosis
            </h3>
            <div className="space-y-3">
              {result.expertMode.differentialDiagnosis?.length > 0 ? (
                result.expertMode.differentialDiagnosis.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-[10px] flex items-center justify-center border border-purple-500/30">
                      {i + 1}
                    </span>
                    <span className="text-sm text-white/80">{item}</span>
                  </div>
                ))
              ) : (
                <p className="text-white/40 text-sm italic">Alternative conditions being analyzed...</p>
              )}
            </div>
          </GlassCard>
        </motion.div>

        {/* Recommended Tests */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          <GlassCard glow="emerald" hover={false} className="p-6 h-full">
            <h3 className="font-display text-xl mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              Recommended Tests
            </h3>
            <ul className="space-y-3">
              {result.expertMode.recommendedTests?.length > 0 ? (
                result.expertMode.recommendedTests.map((test, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-white/80 group">
                    <div className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 group-hover:scale-150 transition-transform" />
                    {test}
                  </li>
                ))
              ) : (
                <li className="text-white/40 text-sm italic">Standard clinical assessment recommended.</li>
              )}
            </ul>
          </GlassCard>
        </motion.div>
      </div>

      {/* Clinical Reasoning (Large Block) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <GlassCard hover={false} className="p-6 bg-gradient-to-br from-white/[0.03] to-white/0">
          <h3 className="text-sm font-semibold text-white/50 uppercase tracking-widest mb-4">Clinical Reasoning & Findings</h3>
          <p className="text-white/70 italic leading-relaxed font-serif text-lg border-l-2 border-white/20 pl-6 py-2">
            "{result.clinicalReasoning || "Observation data pending..."}"
          </p>
        </GlassCard>
      </motion.div>

      {/* Key Ingredients for You */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <GlassCard glow="gold" hover={false} className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-display text-2xl">Key Ingredients for You</h3>
            <Droplets className="w-6 h-6 text-indian-gold" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.keyIngredients?.length > 0 ? (
              result.keyIngredients.map((item, i) => (
                <div key={i} className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/[0.08] transition-colors group">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-indian-gold group-hover:animate-pulse" />
                    <strong className="text-indian-gold font-display text-lg tracking-tight">{item.name}</strong>
                  </div>
                  <p className="text-sm text-white/80 mb-3 leading-snug">{item.benefit}</p>
                  <div className="mt-auto pt-3 border-t border-white/5">
                    <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1 font-bold">Protocol</div>
                    <p className="text-xs text-white/50 leading-relaxed font-medium">{item.usage}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-white/40 italic col-span-full text-center py-8 border-2 border-dashed border-white/5 rounded-2xl">
                Identifying ingredient synergies for your skin...
              </p>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* Disclaimer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20"
      >
        <p className="text-amber-300/80 text-sm text-center">
          <strong>Medical Disclaimer:</strong> DERMAS provides AI-powered insights for informational purposes only. This is not a formal medical diagnosis. Consult a licensed dermatologist for all medical concerns.
        </p>
      </motion.div>
    </div>
  )
}

