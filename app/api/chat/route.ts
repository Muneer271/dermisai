import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { chatReply } from '@/lib/ai/clients'
import { buildUserSkinContext } from '@/lib/ai/context'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { messages } = await req.json()

    if (!messages) {
      return NextResponse.json(
        { error: 'messages are required' },
        { status: 400 }
      )
    }

    const userId = user.id

    // Build context safely
    let skinContext = 'No skin data available yet.'
    try {
      skinContext = await buildUserSkinContext(userId)
    } catch (err) {
      console.error('Context build failed:', err instanceof Error ? err.message : 'unknown')
    }

    const systemPrompt = `You are DERMA, a personal AI skincare 
assistant for Indian users. Be warm, concise, and specific.

${skinContext}

RULES:
- Always reference the user's actual scan results above
- If no scan exists, ask them to scan first at /analyze/skin  
- Never recommend allergens from their avoid list
- Recommend Indian brands first: Minimalist, Dot and Key, 
  Plum, The Derma Co, Mamaearth, mCaffeine
- Keep replies under 100 words unless user asks for detail
- For medical concerns say: see a dermatologist in person`

    const recentMessages = messages.slice(-8)

    // Get non-streaming response
    const response = await chatReply(recentMessages, systemPrompt)

    // Save to Supabase
    if (userId) {
      await supabase
        .from('chat_sessions')
        .upsert({
          user_id: userId,
          messages: [...messages, { role: "assistant", content: response }],
          updated_at: new Date().toISOString()
        })
    }

    return NextResponse.json({ response })

  } catch (err) {
    console.error('Chat route error:', err instanceof Error ? err.message : 'unknown')
    return NextResponse.json(
      { error: 'An issue occurred during the chat session. Please try again.' },
      { status: 500 }
    )
  }
}
