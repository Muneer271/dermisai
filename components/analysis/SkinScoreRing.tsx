"use client"

import { motion } from "framer-motion"

interface SkinScoreRingProps {
  score: number
  size?: number
  strokeWidth?: number
  label?: string
}

export function SkinScoreRing({ score, size = 120, strokeWidth = 8, label }: SkinScoreRingProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (score / 100) * circumference

  const getColor = (s: number) => {
    if (s <= 40) return { stroke: "#EF4444", glow: "rgba(239,68,68,0.3)" }
    if (s <= 70) return { stroke: "#F59E0B", glow: "rgba(245,158,11,0.3)" }
    return { stroke: "#10B981", glow: "rgba(16,185,129,0.3)" }
  }

  const { stroke, glow } = getColor(score)

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="font-display text-3xl font-bold"
            style={{ color: stroke }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            {score}
          </motion.span>
          <span className="text-white/50 text-xs">/ 100</span>
        </div>
      </div>
      {label && (
        <p className="text-white/60 text-sm mt-2">{label}</p>
      )}
    </div>
  )
}
