import { GlassCard } from "@/components/glass/GlassCard"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils/cn"

interface RoutineStep {
  order: number
  product_name: string
  instruction: string
  amount?: string
  wait_time?: string
  notes?: string
}

interface RoutineCardProps {
  routine: {
    id: number
    routine_type: string
    steps: RoutineStep[]
    is_active: boolean
    created_at: string
  }
  className?: string
}

const routineTypeLabels: Record<string, string> = {
  skin_am: "AM Routine",
  skin_pm: "PM Routine",
  hair_weekly: "Weekly Hair Care",
  hair_monthly: "Monthly Hair Treatment",
}

const routineTypeColors: Record<string, string> = {
  skin_am: "text-indian-gold",
  skin_pm: "text-sky-blue-light",
  hair_weekly: "text-terracotta-light",
  hair_monthly: "text-purple-300",
}

export function RoutineCard({ routine, className }: RoutineCardProps) {
  const label = routineTypeLabels[routine.routine_type]
  const colorClass = routineTypeColors[routine.routine_type]

  return (
    <GlassCard className={cn("p-5", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={cn("font-display text-xl", colorClass)}>{label}</h3>
        <span
          className={cn(
            "px-2 py-0.5 text-xs rounded-full font-medium",
            routine.is_active
              ? "bg-green-500/15 text-green-400 border border-green-500/30"
              : "bg-zinc-500/15 text-zinc-400 border border-zinc-500/30"
          )}
        >
          {routine.is_active ? "Active" : "Archived"}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {routine.steps.map((step, index) => (
          <motion.div
            key={step.order}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.08 }}
            className="flex items-start gap-3"
          >
            <span
              className={cn(
                "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                "bg-white/10 text-white"
              )}
            >
              {step.order}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">{step.product_name}</p>
              <p className="text-xs text-zinc-400 mt-0.5">{step.instruction}</p>
              {(step.amount || step.wait_time) && (
                <div className="flex gap-3 mt-1">
                  {step.amount && (
                    <span className="text-xs text-sky-blue-light">
                      Amount: {step.amount}
                    </span>
                  )}
                  {step.wait_time && (
                    <span className="text-xs text-terracotta-light">
                      Wait: {step.wait_time}
                    </span>
                  )}
                </div>
              )}
              {step.notes && (
                <p className="text-xs text-zinc-500 mt-1 italic">{step.notes}</p>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  )
}
