import { motion } from "framer-motion"
import { Sun, Wind, AlertTriangle, Droplets } from "lucide-react"
import { cn } from "@/lib/utils/cn"

interface ClimateWidgetProps {
  data: {
    city: string
    temperature: number
    humidity: number
    uv_index: number
    aqi: number
    condition: string
    routine_warnings: { type: string; message: string; severity: string }[]
  }
  className?: string
}

export function ClimateWidget({ data, className }: ClimateWidgetProps) {
  const hasHighUV = data.uv_index > 6
  const hasHighAQI = data.aqi > 150

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("p-4 rounded-xl bg-white/5 border border-white/10", className)}
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-white">{data.city}</h4>
        <span className="text-xs text-zinc-400 capitalize">{data.condition}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2">
          <Sun className={cn("w-4 h-4", hasHighUV ? "text-red-400" : "text-indian-gold")} />
          <div>
            <p className="text-xs text-zinc-400">UV Index</p>
            <p className={cn("text-sm font-semibold", hasHighUV ? "text-red-400" : "text-white")}>
              {data.uv_index}
              {hasHighUV && <AlertTriangle className="w-3 h-3 inline ml-1" />}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Droplets className="w-4 h-4 text-sky-blue-light" />
          <div>
            <p className="text-xs text-zinc-400">Humidity</p>
            <p className="text-sm font-semibold text-white">{data.humidity}%</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Wind className={cn("w-4 h-4", hasHighAQI ? "text-red-400" : "text-zinc-400")} />
          <div>
            <p className="text-xs text-zinc-400">AQI</p>
            <p className={cn("text-sm font-semibold", hasHighAQI ? "text-red-400" : "text-white")}>
              {data.aqi}
              {hasHighAQI && <AlertTriangle className="w-3 h-3 inline ml-1" />}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-terracotta-light" />
          <div>
            <p className="text-xs text-zinc-400">Temp</p>
            <p className="text-sm font-semibold text-white">{data.temperature}°C</p>
          </div>
        </div>
      </div>

      {data.routine_warnings.length > 0 && (
        <div className="mt-3 pt-3 border-t border-white/10 space-y-1">
          {data.routine_warnings.map((warning, i) => (
            <p key={i} className="text-xs text-terracotta-light flex items-start gap-1">
              <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
              {warning.message}
            </p>
          ))}
        </div>
      )}
    </motion.div>
  )
}
