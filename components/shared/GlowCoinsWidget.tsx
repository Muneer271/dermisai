import { motion } from "framer-motion"
import { Coins } from "lucide-react"
import { cn } from "@/lib/utils/cn"

interface GlowCoinsWidgetProps {
  balance: number
  className?: string
}

export function GlowCoinsWidget({ balance, className }: GlowCoinsWidgetProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-indian-gold/10 to-indian-gold-dark/5 border border-indian-gold/20",
        className
      )}
    >
      <div className="w-9 h-9 rounded-full bg-indian-gold/20 flex items-center justify-center">
        <Coins className="w-5 h-5 text-indian-gold" />
      </div>
      <div>
        <p className="text-xs text-zinc-400">Glow Coins</p>
        <p className="font-display text-xl text-indian-gold">{balance.toLocaleString()}</p>
      </div>
    </motion.div>
  )
}
