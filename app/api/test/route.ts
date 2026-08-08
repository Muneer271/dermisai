import { NextResponse } from 'next/server'
import { chatReply } from '@/lib/ai/clients'

export async function GET() {
  try {
    const reply = await chatReply(
      [{ role: 'user', content: 'Say: DERMAS AI is working' }],
      'You are a test assistant.'
    )
    return NextResponse.json({ 
      status: 'ok', 
      kimi_reply: reply 
    })
  } catch (err) {
    return NextResponse.json({ 
      status: 'error', 
      message: err instanceof Error ? err.message : 'Unknown error'
    }, { status: 500 })
  }
}
