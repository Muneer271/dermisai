import { cn } from "@/lib/utils/cn"
import type { IngredientVerdict } from "@/lib/supabase/types"

interface IngredientBadgeProps {
  verdict: IngredientVerdict
  size?: "sm" | "md"
  className?: string
}

const verdictConfig = {
  safe: {
    bg: "bg-green-500/15",
    border: "border-green-500/30",
    text: "text-green-400",
    label: "Safe",
  },
  caution: {
    bg: "bg-yellow-500/15",
    border: "border-yellow-500/30",
    text: "text-yellow-400",
    label: "Caution",
  },
  avoid: {
    bg: "bg-red-500/15",
    border: "border-red-500/30",
    text: "text-red-400",
    label: "Avoid",
  },
  unknown: {
    bg: "bg-zinc-500/15",
    border: "border-zinc-500/30",
    text: "text-zinc-400",
    label: "Unknown",
  },
}

export function IngredientBadge({ verdict, size = "sm", className }: IngredientBadgeProps) {
  const config = verdictConfig[verdict.verdict] || verdictConfig.unknown

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-medium",
        config.bg,
        config.border,
        config.text,
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        className
      )}
      title={verdict.reason || undefined}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          verdict.verdict === "safe" && "bg-green-400",
          verdict.verdict === "caution" && "bg-yellow-400",
          verdict.verdict === "avoid" && "bg-red-400",
          verdict.verdict === "unknown" && "bg-zinc-400"
        )}
      />
      {verdict.ingredient}
      <span className="opacity-60">({config.label})</span>
    </span>
  )
}
