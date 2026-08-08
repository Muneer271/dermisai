import { motion } from "framer-motion"
import { Share2, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils/cn"

interface SkinHoroscopeProps {
  horoscope: {
    title: string
    prediction: string
    lucky_ingredient: string
    avoid_today: string
    skin_focus: string
    week: string
  }
  className?: string
}

export function SkinHoroscope({ horoscope, className }: SkinHoroscopeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "relative overflow-hidden rounded-2xl p-5",
        "bg-gradient-to-br from-purple-900/40 via-charcoal-mid to-indian-gold-dark/20",
        "border border-purple-500/20",
        className
      )}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-indian-gold/10 to-transparent rounded-full -translate-y-8 translate-x-8" />

      <div className="relative flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indian-gold" />
          <h3 className="font-display text-lg text-white">{horoscope.title}</h3>
        </div>
        <button className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-zinc-400 hover:text-white">
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-purple-300 mb-3">{horoscope.week}</p>

      <p className="text-sm text-zinc-300 leading-relaxed mb-4">
        {horoscope.prediction}
      </p>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-2 rounded-lg bg-white/5">
          <p className="text-xs text-zinc-400">Lucky Ingredient</p>
          <p className="text-sm font-medium text-indian-gold">{horoscope.lucky_ingredient}</p>
        </div>
        <div className="p-2 rounded-lg bg-white/5">
          <p className="text-xs text-zinc-400">Avoid Today</p>
          <p className="text-sm font-medium text-terracotta-light">{horoscope.avoid_today}</p>
        </div>
        <div className="p-2 rounded-lg bg-white/5">
          <p className="text-xs text-zinc-400">Focus On</p>
          <p className="text-sm font-medium text-sky-blue-light">{horoscope.skin_focus}</p>
        </div>
      </div>
    </motion.div>
  )
}
