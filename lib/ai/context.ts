import { createClient } from '@/lib/supabase/server'

export async function buildUserSkinContext(userId: string): Promise<string> {
  const supabase = await createClient()

  // Fetch everything in parallel
  const [
    { data: profile },
    { data: analysis },
    { data: report },
    { data: routine },
    { data: progress }
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('full_name, skin_type, skin_goals, known_allergies, ingredient_avoid, city, hair_type, hair_goals, fitzpatrick_type')
      .eq('id', userId)
      .single(),

    supabase
      .from('skin_analyses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single(),

    supabase
      .from('skin_analyses')
      .select('full_analysis_json')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single(),

    supabase
      .from('routines')
      .select('routine_type, steps')
      .eq('user_id', userId)
      .eq('is_active', true)
      .limit(2),

    supabase
      .from('progress_entries')
      .select('overall_score, redness_delta, acne_delta, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(3)
  ])

  // Build rich context string
  const context = `
=== USER SKIN PROFILE ===
Name: ${profile?.full_name || 'User'}
City: ${profile?.city || 'India'}
Self-reported skin type: ${profile?.skin_type || 'not set'}
Fitzpatrick skin tone: ${profile?.fitzpatrick_type || 'not set'}
Skin goals: ${profile?.skin_goals?.join(', ') || 'general improvement'}
Known allergies: ${profile?.known_allergies?.join(', ') || 'none'}
Ingredients to avoid: ${profile?.ingredient_avoid?.join(', ') || 'none'}
Hair type: ${profile?.hair_type || 'not set'}
Hair goals: ${profile?.hair_goals?.join(', ') || 'not set'}

=== LATEST AI SKIN SCAN RESULTS ===
${analysis ? `
Primary condition detected: ${analysis.primary_condition}
Secondary conditions: ${analysis.secondary_conditions?.join(', ') || 'none'}
Severity: ${analysis.severity}
Location on face: ${analysis.location_on_face}
AI detected skin type: ${analysis.skin_type_detected}
Confidence score: ${analysis.confidence_score}%
AI notes: ${analysis.ai_notes}
Key ingredients recommended by AI: ${analysis.full_analysis_json?.key_ingredients_needed?.join(', ') || 'none'}
Ingredients AI says to avoid: ${analysis.full_analysis_json?.ingredients_to_avoid?.join(', ') || 'none'}
Urgency level: ${analysis.full_analysis_json?.urgency || 'routine_care'}
Scan date: ${new Date(analysis.created_at).toLocaleDateString('en-IN')}
` : 'No skin scan done yet. Encourage the user to do a scan at /analyze/skin'}

=== DEEP REPORT (from Kimi K2.5 analysis) ===
${report?.full_analysis_json?.report ? `
Condition explanation: ${report.full_analysis_json.report?.condition_explanation || 'not available'}
4-week plan summary: ${JSON.stringify(report.full_analysis_json.report?.four_week_plan || [])}
Lifestyle tips: ${report.full_analysis_json.report?.lifestyle_tips?.join(', ') || 'none'}
Indian products recommended by AI: ${report.full_analysis_json.report?.indian_products_recommended?.join(', ') || 'none'}
` : 'Deep report not generated yet.'}

=== ACTIVE ROUTINES ===
${routine && routine.length > 0 
  ? routine.map(r => `${r.routine_type}: ${JSON.stringify(r.steps)}`).join('\n')
  : 'No active routine yet. User needs to generate one at /routine'}

=== PROGRESS TRACKING ===
${progress && progress.length > 0
  ? `Latest skin score: ${progress[0].overall_score}/100
Redness change: ${progress[0].redness_delta > 0 ? '+' : ''}${progress[0].redness_delta}%
Acne change: ${progress[0].acne_delta > 0 ? '+' : ''}${progress[0].acne_delta}%
Entries tracked: ${progress.length} weeks`
  : 'No progress photos uploaded yet.'}
`

  return context.trim()
}
