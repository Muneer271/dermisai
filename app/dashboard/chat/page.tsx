"use client"

import { useEffect, useState } from "react"
import { ChatInterface } from "@/components/chat/ChatInterface"
import { Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: string
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [skinProfile, setSkinProfile] = useState<{
    skin_type: string | null
    primary_concern: string | null
    city: string | null
  } | null>(null)
  const [hasAnalysis, setHasAnalysis] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setLoading(false)
          return
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("skin_type, city")
          .eq("id", user.id)
          .single()

        const { data: latestAnalysis } = await supabase
          .from("skin_analyses")
          .select("primary_condition")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)

        setSkinProfile({
          skin_type: profile?.skin_type || null,
          primary_concern: latestAnalysis?.[0]?.primary_condition || null,
          city: profile?.city || null,
        })
        setHasAnalysis(!!latestAnalysis?.[0]?.primary_condition)

        const { data: sessions } = await supabase
          .from("chat_sessions")
          .select("messages")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(1)

        if (sessions && sessions[0]?.messages) {
          const msgs = sessions[0].messages as Message[]
          setMessages(msgs.filter((m) => m.role !== "system"))
        }
      } catch (err) {
        console.error("Chat load error:", err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 text-terracotta animate-spin" />
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-0px)] flex flex-col">
      <div className="p-4 border-b border-white/10">
        <h1 className="font-display text-2xl text-white">AI Skin Assistant</h1>
        <p className="text-xs text-zinc-400">Personalized advice based on your skin profile</p>
      </div>
      <ChatInterface
        initialMessages={messages}
        skinProfile={skinProfile || undefined}
        hasAnalysis={hasAnalysis}
        className="flex-1"
      />
    </div>
  )
}
