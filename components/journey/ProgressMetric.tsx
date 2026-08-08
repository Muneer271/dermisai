import { motion, useAnimation } from "framer-motion"
import { useEffect } from "react"
import { cn } from "@/lib/utils/cn"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

interface ProgressMetricProps {
  label: string
  currentValue: number
  previousValue: number
  unit?: string
  higherIsBetter?: boolean
  className?: string
}

export function ProgressMetric({
  label,
  currentValue,
  previousValue,
  unit = "%",
  higherIsBetter = true,
  className,
}: ProgressMetricProps) {
  const controls = useAnimation()
  const change = previousValue !== 0 ? ((currentValue - previousValue) / Math.abs(previousValue)) * 100 : 0
  const isImprovement = higherIsBetter ? change > 0 : change < 0
  const isNeutral = change === 0

  useEffect(() => {
    controls.start({
      width: `${Math.min(Math.abs(change), 100)}%`,
      transition: { duration: 1, ease: "easeOut" },
    })
  }, [change, controls])

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-400">{label}</span>
        <div className="flex items-center gap-1">
          {isImprovement ? (
            <TrendingUp className="w-4 h-4 text-green-400" />
          ) : isNeutral ? (
            <Minus className="w-4 h-4 text-zinc-400" />
          ) : (
            <TrendingDown className="w-4 h-4 text-red-400" />
          )}
          <span
            className={cn(
              "text-sm font-semibold",
              isImprovement
                ? "text-green-400"
                : isNeutral
                ? "text-zinc-400"
                : "text-red-400"
            )}
          >
            {change > 0 ? "+" : ""}
            {change.toFixed(1)}{unit}
          </span>
        </div>
      </div>
      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={controls}
          className={cn(
            "h-full rounded-full",
            isImprovement
              ? "bg-gradient-to-r from-green-500 to-green-400"
              : isNeutral
              ? "bg-zinc-500"
              : "bg-gradient-to-r from-red-500 to-red-400"
          )}
        />
      </div>
      <div className="flex justify-between text-xs text-zinc-500">
        <span>Before: {previousValue}{unit}</span>
        <span>Now: {currentValue}{unit}</span>
      </div>
    </div>
  )
}
