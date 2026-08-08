import { motion } from "framer-motion"
import { cn } from "@/lib/utils/cn"
import { Droplets, Sun, Moon, Sparkles, Shield } from "lucide-react"
import type { LucideIcon } from "lucide-react"

interface StepTimelineProps {
  steps: {
    order: number
    product_name?: string
    title?: string
    instruction?: string
    description?: string
    amount?: string
    wait_time?: string
    notes?: string
    icon?: string
    time?: string
  }[]
  className?: string
}

const iconMap: Record<string, LucideIcon> = {
  cleanser: Droplets,
  sunscreen: Sun,
  night: Moon,
  serum: Sparkles,
  moisturizer: Shield,
  default: Droplets,
}

export function StepTimeline({ steps, className }: StepTimelineProps) {
  return (
    <div className={cn("relative flex flex-col gap-0", className)}>
      {steps.map((step, index) => {
        const Icon = iconMap[step.icon || "default"] || iconMap.default
        const isLast = index === steps.length - 1

        return (
          <motion.div
            key={step.order}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex gap-4"
          >
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-sky-blue-light z-10">
                <Icon className="w-5 h-5" />
              </div>
              {!isLast && (
                <div className="w-px h-12 bg-gradient-to-b from-white/20 to-transparent" />
              )}
            </div>
            <div className="pb-8">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-terracotta">
                  Step {step.order}
                </span>
                {step.time && (
                  <span className="text-xs text-zinc-500">{step.time}</span>
                )}
              </div>
              <h4 className="font-display text-lg text-white mt-0.5">
                {step.product_name || step.title}
              </h4>
              <p className="text-sm text-zinc-400 mt-1">{step.instruction || step.description}</p>
              {(step.amount || step.wait_time) && (
                <div className="flex gap-3 mt-1">
                  {step.amount && <span className="text-xs text-sky-blue-light">Amount: {step.amount}</span>}
                  {step.wait_time && <span className="text-xs text-terracotta-light">Wait: {step.wait_time}</span>}
                </div>
              )}
              {step.notes && <p className="text-xs text-zinc-500 mt-1 italic">{step.notes}</p>}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
