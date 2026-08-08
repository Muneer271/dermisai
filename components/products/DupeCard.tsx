import { GlassCard } from "@/components/glass/GlassCard"
import { motion } from "framer-motion"
import { ArrowRight, Check, TrendingDown } from "lucide-react"
import { cn } from "@/lib/utils/cn"

interface DupeCardProps {
  original: {
    name: string
    brand: string
    price: number
    currency: string
    image_url?: string
    concerns: string[]
  }
  dupe: {
    name: string
    brand: string
    price: number
    currency: string
    image_url?: string
    concerns: string[]
    is_indian_brand: boolean
  }
  className?: string
}

export function DupeCard({ original, dupe, className }: DupeCardProps) {
  const savings = original.price - dupe.price
  const savingsPercent = Math.round((savings / original.price) * 100)

  return (
    <GlassCard glow="gold" className={cn("p-5", className)}>
      <div className="flex flex-col md:flex-row gap-5">
        {/* Original */}
        <div className="flex-1 flex flex-col gap-3">
          <span className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
            Original
          </span>
          <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-charcoal-mid">
            {original.image_url ? (
              <img
                src={original.image_url}
                alt={original.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-charcoal-light text-4xl font-display">
                {original.name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <p className="text-xs text-zinc-400">{original.brand}</p>
            <h3 className="font-display text-lg text-white">{original.name}</h3>
          </div>
          <p className="font-display text-2xl text-zinc-300">
            ₹{original.price.toLocaleString()}
          </p>
          <div className="flex flex-wrap gap-1">
            {original.concerns.map((c) => (
              <span
                key={c}
                className="px-2 py-0.5 text-xs rounded-full bg-white/5 text-zinc-400 border border-white/10"
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        {/* Arrow */}
        <div className="flex items-center justify-center">
          <motion.div
            className="flex items-center justify-center w-10 h-10 rounded-full bg-terracotta/20 text-terracotta-light"
            animate={{ x: [0, 4, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          >
            <ArrowRight className="w-5 h-5" />
          </motion.div>
        </div>

        {/* Dupe */}
        <div className="flex-1 flex flex-col gap-3 relative">
          <span className="text-xs uppercase tracking-wider text-indian-gold font-semibold">
            Indian Alternative
          </span>
          <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-charcoal-mid">
            {dupe.image_url ? (
              <img
                src={dupe.image_url}
                alt={dupe.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-charcoal-light text-4xl font-display">
                {dupe.name.charAt(0)}
              </div>
            )}
            {dupe.is_indian_brand && (
              <span className="absolute top-2 left-2 px-2 py-0.5 text-xs font-semibold rounded-full bg-terracotta text-white">
                Made in India
              </span>
            )}
          </div>
          <div>
            <p className="text-xs text-zinc-400">{dupe.brand}</p>
            <h3 className="font-display text-lg text-white">{dupe.name}</h3>
          </div>
          <p className="font-display text-2xl text-indian-gold">
            ₹{dupe.price.toLocaleString()}
          </p>
          <div className="flex flex-wrap gap-1">
            {dupe.concerns.map((c) => (
              <span
                key={c}
                className="px-2 py-0.5 text-xs rounded-full bg-indian-gold/10 text-indian-gold-light border border-indian-gold/20"
              >
                {c}
              </span>
            ))}
          </div>

          {/* Savings Badge */}
          <div className="absolute -top-2 -right-2 px-3 py-1.5 rounded-full bg-terracotta text-white text-sm font-bold shadow-lg flex items-center gap-1">
            <TrendingDown className="w-4 h-4" />
            Save ₹{savings.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Savings Summary */}
      <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Check className="w-4 h-4 text-green-400" />
          <span className="text-sm text-zinc-300">
            Same key ingredients matched
          </span>
        </div>
        <span className="font-display text-lg text-terracotta-light">
          {savingsPercent}% cheaper
        </span>
      </div>
    </GlassCard>
  )
}
