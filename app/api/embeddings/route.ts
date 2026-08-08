import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { analysis, quiz } = body

    if (!analysis && !quiz) {
      return NextResponse.json({ error: "Analysis or quiz data is required" }, { status: 400 })
    }

    const { buildUserProfileText, generateEmbedding } = await import("@/lib/embeddings/generate")
    const profileText = buildUserProfileText(analysis || {}, quiz || {})
    const embedding = await generateEmbedding(profileText)

    return NextResponse.json({ embedding, profileText })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate embedding"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
