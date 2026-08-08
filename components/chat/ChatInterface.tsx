"use client"

import { useState, useRef, useEffect } from "react"
import { motion } from "framer-motion"
import { Send, Bot, User } from "lucide-react"
import { cn } from "@/lib/utils/cn"
import { MessageBubble } from "./MessageBubble"
import { createClient } from "@/lib/supabase/client"

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: string
}

// Simple ID generator to avoid hydration issues
let messageIdCounter = 0

function generateMessageId(): string {
  // Use a combination of timestamp and counter to minimize collisions
  // Reset counter periodically to avoid overflow
  if (messageIdCounter > 10000) {
    messageIdCounter = 0
  }
  return `${Date.now()}-${messageIdCounter++}`
}

interface ChatInterfaceProps {
  initialMessages?: Message[]
  skinProfile?: {
    skin_type: string | null
    primary_concern: string | null
    city: string | null
  }
  onSend?: (message: string) => Promise<string>
  className?: string
  hasAnalysis?: boolean
}

export function ChatInterface({
  initialMessages = [],
  skinProfile,
  onSend,
  className,
  hasAnalysis = false,
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function getUser() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) setUserId(user.id)
    }
    getUser()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

     const handleSubmit = async (e: React.FormEvent) => {
     e.preventDefault()
     if (!input.trim() || isLoading) return

     const userMessage: Message = {
       id: generateMessageId(),
       role: "user",
       content: input.trim(),
       timestamp: new Date().toISOString(),
     }

     setMessages((prev) => [...prev, userMessage])
     setInput("")
     setIsLoading(true)

     try {
       const allMessages = [...messages, userMessage].map(m => ({
         role: m.role,
         content: m.content,
       }))

       const response = await fetch("/api/chat", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ userId, messages: allMessages }),
       })

       if (!response.ok) {
         const errData = await response.json()
         throw new Error(errData.error || "Chat failed")
       }

       // Parse JSON response (non-streaming)
       const data = await response.json()
       const assistantText = data.response || ""

       if (!assistantText) {
         throw new Error("Empty response from AI")
       }

       // Add assistant message
       const assistantId = generateMessageId()
       setMessages((prev) => [...prev, {
         id: assistantId,
         role: "assistant",
         content: assistantText,
         timestamp: new Date().toISOString(),
       }])

       // Save to Supabase after response
       if (userId) {
         const supabase = createClient()
         await supabase
           .from('chat_sessions')
           .upsert({
             user_id: userId,
             messages: [...allMessages, { role: "assistant", content: assistantText }],
             updated_at: new Date().toISOString()
           }, { onConflict: 'user_id' })
       }
     } catch (err) {
       const errorMessage: Message = {
         id: generateMessageId(),
         role: "assistant",
         content: err instanceof Error ? err.message : "Sorry, something went wrong. Please try again.",
         timestamp: new Date().toISOString(),
       }
       setMessages((prev) => [...prev, errorMessage])
     } finally {
       setIsLoading(false)
     }
   }

  const systemMessage = skinProfile
    ? `User Profile: Skin type: ${skinProfile.skin_type || "Not set"}. Primary concern: ${skinProfile.primary_concern || "Not set"}. Location: ${skinProfile.city || "Not set"}. Provide personalized skincare advice.`
    : undefined

  const suggestions = [
    "What does my scan say about my skin condition?",
    "Show me my 4-week improvement plan",
    "What Indian products should I use for my condition?",
    "Which ingredients should I avoid based on my scan?",
    "How is my skin improving over time?",
    "What should I do differently in my morning routine?"
  ]

  const handleSuggestionClick = (text: string) => {
    setInput(text)
  }

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {systemMessage && (
        <div className="px-4 py-3 border-b border-white/10 bg-white/5">
          <p className="text-xs text-zinc-400">
            <span className="text-sky-blue-light">System:</span> {systemMessage}
          </p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <Bot className="w-12 h-12 text-sky-blue-light mb-3" />
            <h3 className="font-display text-xl text-white mb-1">
              Ask DERMA AI
            </h3>
            <p className="text-sm text-zinc-400 max-w-xs mb-6">
              Get personalized skincare advice based on your skin analysis, climate, and goals.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 w-full max-w-lg">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSuggestionClick(s)}
                  className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-300 hover:bg-white/10 hover:text-white hover:border-sky-blue/30 transition-all text-left"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-full bg-sky-blue/20 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-sky-blue-light" />
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white/10 border border-white/10">
              <div className="flex gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-white/10">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your skin, products, routines..."
            className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-sky-blue/50 focus:ring-1 focus:ring-sky-blue/50 text-sm"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-4 py-3 rounded-xl bg-terracotta text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-terracotta-dark transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  )
}
