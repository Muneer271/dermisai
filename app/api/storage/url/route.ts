import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getImageUrl } from '@/lib/supabase/storage'

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const path = searchParams.get('path')

    if (!path) {
      return NextResponse.json({ error: 'Path is required' }, { status: 400 })
    }

    // Security check: Ensure the path belongs to the user
    // In our configuration, paths are always {user_id}/{filename}
    if (!path.startsWith(user.id)) {
       return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const url = await getImageUrl(path)
    
    if (!url) {
      return NextResponse.json({ error: 'Failed to generate signed URL' }, { status: 500 })
    }

    return NextResponse.json({ url })
  } catch (err) {
    console.error('Storage URL error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
