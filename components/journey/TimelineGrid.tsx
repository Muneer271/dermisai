import { motion } from "framer-motion"
import { cn } from "@/lib/utils/cn"
import { Camera } from "lucide-react"
import { AnalysisImage } from "@/components/analysis/AnalysisImage"

interface TimelineGridProps {
  entries: {
    id: number
    image_url: string
    week_number: number | null
    overall_score: number | null
    ai_comparison_notes: string | null
    created_at: string
  }[]
  className?: string
}

export function TimelineGrid({ entries, className }: TimelineGridProps) {
  const sortedEntries = [...entries].sort((a, b) => (a.week_number || 0) - (b.week_number || 0))

  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4", className)}>
      {sortedEntries.map((entry, index) => (
        <TimelineEntry key={entry.id} entry={entry} index={index} />
      ))}
    </div>
  )
}

function TimelineEntry({ entry, index }: { entry: TimelineGridProps["entries"][0]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
      className="group relative rounded-xl overflow-hidden bg-charcoal-mid aspect-square"
    >
      {entry.image_url ? (
        <AnalysisImage
          src={entry.image_url}
          alt={`Week ${entry.week_number || "?"}`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 bg-white/5">
          <Camera className="w-8 h-8 mb-2" />
          <span className="text-xs">Week {entry.week_number || "?"}</span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-3">
        <span className="text-xs font-semibold text-indian-gold">
          Week {entry.week_number || "?"}
        </span>
        {entry.overall_score !== null && (
          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-xs text-white">
              Score: {entry.overall_score}
            </span>
          </div>
        )}
      </div>
      {entry.ai_comparison_notes && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="px-2 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-xs text-white max-w-[160px]">
            {entry.ai_comparison_notes}
          </div>
        </div>
      )}
    </motion.div>
  )
}
