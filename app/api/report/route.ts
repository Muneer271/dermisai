import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateReport } from '@/lib/ai/clients'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { analysisId } = await req.json()

    if (!analysisId) {
      return NextResponse.json(
        { error: 'analysisId required' },
        { status: 400 }
      )
    }

    const userId = user.id



    // Get the skin analysis
    const { data: analysis, error: analysisError } = await supabase
      .from('skin_analyses')
      .select('*')
      .eq('id', analysisId)
      .eq('user_id', userId)
      .single()

    if (analysisError || !analysis) {
      return NextResponse.json(
        { error: 'Analysis not found' },
        { status: 404 }
      )
    }

    // Get user profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('skin_type, skin_goals, known_allergies, city')
      .eq('id', userId)
      .single()

    const userProfileText = `
      Skin type: ${profile?.skin_type || 'unknown'}
      Goals: ${profile?.skin_goals?.join(', ') || 'general improvement'}
      Known allergies: ${profile?.known_allergies?.join(', ') || 'none'}
      City: ${profile?.city || 'India'}
    `

    const analysisText = `
      Primary condition: ${analysis.primary_condition}
      Secondary: ${analysis.secondary_conditions?.join(', ')}
      Severity: ${analysis.severity}
      Location: ${analysis.location_on_face}
      Skin type detected: ${analysis.skin_type_detected}
    `

    // Call Kimi K2.5 thinking mode for deep report
    const rawReport = await generateReport(analysisText, userProfileText)

    if (!rawReport) {
      return NextResponse.json(
        { error: 'Report generation failed' },
        { status: 500 }
      )
    }

    let report
    try {
      const cleaned = rawReport.replace(/```json|```/g, '').trim()
      report = JSON.parse(cleaned)
    } catch {
      return NextResponse.json(
        { error: 'Could not parse report' },
        { status: 500 }
      )
    }

    // Save report back into the skin_analyses row
    await supabase
      .from('skin_analyses')
      .update({
        full_analysis_json: {
          ...analysis.full_analysis_json,
          report: report
        }
      })
      .eq('id', analysisId)

    return NextResponse.json({ success: true, report })

  } catch (err) {
    console.error('Report error:', err)
    return NextResponse.json(
      { error: 'Failed to generate your detailed report. Please try again.' },
      { status: 500 }
    )
  }
}
