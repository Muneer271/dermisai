import { motion } from "framer-motion"
import { Bot, User } from "lucide-react"
import { cn } from "@/lib/utils/cn"

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: string
}

interface MessageBubbleProps {
  message: Message
  className?: string
}

export function MessageBubble({ message, className }: MessageBubbleProps) {
  const isUser = message.role === "user"
  const isSystem = message.role === "system"

  if (isSystem) {
    return null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex items-start gap-3", isUser && "flex-row-reverse", className)}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
          isUser
            ? "bg-terracotta/20"
            : "bg-sky-blue/20"
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-terracotta-light" />
        ) : (
          <Bot className="w-4 h-4 text-sky-blue-light" />
        )}
      </div>

      <div
        className={cn(
          "max-w-[80%] px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-terracotta/20 border border-terracotta/30 rounded-2xl rounded-tr-sm text-white"
            : "bg-white/10 border border-white/10 rounded-2xl rounded-tl-sm text-zinc-200"
        )}
      >
        {message.content}
      </div>
    </motion.div>
  )
}
