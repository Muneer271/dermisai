import { cn } from "@/lib/utils/cn"
import { motion, type HTMLMotionProps } from "framer-motion"

interface GlassCardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: React.ReactNode
  glow?: "terracotta" | "blue" | "gold" | "purple" | "emerald" | "none"
  elevated?: boolean
  hover?: boolean
}

export function GlassCard({
  children,
  glow = "none",
  elevated = false,
  hover = true,
  className,
  ...props
}: GlassCardProps) {
  const glowClass = glow === "none" ? "" : `glow-${glow}`
  const baseClass = elevated ? "glass-card-elevated" : "glass-card"

  return (
    <motion.div
      className={cn(
        baseClass,
        glowClass,
        hover && "transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
        className
      )}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      {...props}
    >
      {children}
    </motion.div>
  )
}
