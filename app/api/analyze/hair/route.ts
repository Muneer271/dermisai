import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { analyzePhoto } from '@/lib/ai/clients'
import { uploadBase64Image } from '@/lib/supabase/storage'
import { v4 as uuidv4 } from 'uuid'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

// ─── Validation constants ───────────────────────────────────────────────────
const VALID_DAMAGE_LEVELS = ['none', 'mild', 'moderate', 'severe']
const VALID_DENSITIES = ['thin', 'medium', 'thick']

// ─── Sanitization helpers ───────────────────────────────────────────────────
function sanitizeDamageLevel(val: unknown): string {
  const s = String(val || '').toLowerCase().trim()
  return VALID_DAMAGE_LEVELS.includes(s) ? s : 'mild'
}

function sanitizeDensity(val: unknown): string {
  const s = String(val || '').toLowerCase().trim()
  return VALID_DENSITIES.includes(s) ? s : 'medium'
}

function sanitizeString(val: unknown, fallback: string): string {
  const s = String(val || '').trim()
  return s.length > 0 ? s : fallback
}

function sanitizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String).filter(Boolean)
  if (typeof val === 'string') return val.split(',').map(s => s.trim()).filter(Boolean)
  return []
}

// ─── Fallback: parse markdown bullet-list responses into JSON ───────────────
function parseMarkdownResponse(text: string) {
  const getValue = (key: string): string => {
    const regex = new RegExp(`\\*\\s*${key}\\s*:\\s*(.+)`, 'i')
    const match = text.match(regex)
    return match ? match[1].trim().replace(/\*\*/g, '') : ''
  }

  const parseArray = (val: string): string[] => {
    if (!val) return []
    return val.split(',').map(s => s.trim().replace(/\*\*/g, '')).filter(Boolean)
  }

  return {
    hair_type_detected: getValue('Hair Type'),
    damage_level: getValue('Damage Level').toLowerCase(),
    scalp_condition: getValue('Scalp Condition'),
    density: getValue('Density').toLowerCase(),
    primary_concerns: parseArray(getValue('Primary Concerns')),
    ai_notes: getValue('AI Notes'),
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { imageBase64 } = await req.json()

    if (!imageBase64) {
      return NextResponse.json(
        { error: 'imageBase64 is required' },
        { status: 400 }
      )
    }

    if (imageBase64.length > 7_000_000) {
      return NextResponse.json(
        { error: 'Image too large. Maximum 5MB.' },
        { status: 400 }
      )
    }

    const prompt = `You are a clinical trichology and hair health expert specializing in South Asian hair types.
Analyze the provided hair and scalp image. Look for markers of damage, scalp health (dryness, oiliness, dandruff), and hair density.

Return ONLY a JSON object. No markdown, no bullet points, no explanations.

{
  "analysis_logic": "Deep reasoning about the visual markers found in the image (cuticle health, scalp condition, density).",
  "hair_type_detected": "straight" | "wavy" | "curly" | "coily",
  "damage_level": "none" | "mild" | "moderate" | "severe",
  "scalp_condition": "detailed description of scalp health",
  "density": "thin" | "medium" | "thick",
  "primary_concerns": ["concern1", "concern2"],
  "ai_notes": "One friendly, authoritative sentence for the user."
}

CRITICAL RULES:
1. "damage_level" must be EXACTLY "none", "mild", "moderate", or "severe".
2. "density" must be EXACTLY "thin", "medium", or "thick".
3. "hair_type_detected" must be EXACTLY "straight", "wavy", "curly", or "coily".
4. "analysis_logic" must contain your step-by-step observational reasoning before finalizing the classification.
5. Return ONLY the JSON object. Nothing else.`

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('AI_TIMEOUT')), 30000)
    )

    let rawResult: string | null = null
    try {
      rawResult = await Promise.race([
        analyzePhoto(imageBase64, prompt),
        timeoutPromise
      ]) as string
    } catch (err: any) {
      if (err.message === 'AI_TIMEOUT') {
        return NextResponse.json(
          { error: 'timeout', message: 'Analysis took too long. Please retry.' },
          { status: 504 }
        )
      }
      throw err // Let the outer catch handle other AI errors
    }

    if (!rawResult) {
      return NextResponse.json(
        { error: 'AI analysis failed. Please try again.' },
        { status: 500 }
      )
    }

    // Parse JSON from response
    let analysis
    try {
      let cleaned = rawResult.replace(/```(?:json)?\s*/g, '').replace(/```\s*$/g, '').trim()
      
      try {
        analysis = JSON.parse(cleaned)
      } catch {
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          analysis = JSON.parse(jsonMatch[0])
        } else {
          analysis = parseMarkdownResponse(rawResult)
        }
      }
    } catch (parseErr) {
      console.error('JSON parse error. Raw response:', rawResult)
      return NextResponse.json(
        { error: `Could not parse AI response: ${parseErr instanceof Error ? parseErr.message : 'Invalid JSON'}` },
        { status: 500 }
      )
    }

    // ─── Sanitize ALL fields before DB insert ───────────────────────────────
    // Upload to Storage
    const fileName = `${uuidv4()}.jpg`
    const storagePath = `${user.id}/${fileName}`
    const uploadedPath = await uploadBase64Image(imageBase64, storagePath)

    if (!uploadedPath) {
      console.error('Hair analysis image upload failed')
    }

    const payload = {
      user_id: user.id,
      image_url: uploadedPath || 'failed_to_upload',
      hair_condition: sanitizeString(analysis.primary_condition, 'Hair analysis'),
      damage_level: sanitizeDamageLevel(analysis.damage_level),
      scalp_condition: sanitizeString(analysis.scalp_condition, 'Normal scalp condition'),
      density: sanitizeDensity(analysis.density),
      primary_concerns: sanitizeStringArray(analysis.primary_concerns),
      full_analysis_json: analysis,
      ai_notes: sanitizeString(analysis.ai_notes, 'AI hair analysis completed. Review results and follow recommended routine.'),
    }

    // ─── Insert with detailed error logging ─────────────────────────────────
    const { data, error } = await supabase
      .from('hair_analyses')
      .insert(payload)
      .select()
      .single()

    if (error) {
      console.error('Database insertion failed:', error.message)
      return NextResponse.json(
        { error: 'Failed to save analysis results. Please try again later.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ 
      success: true, 
      analysis,
      analysisId: data.id 
    })

  } catch (err: any) {
    console.error('Hair analysis error:', err)
    return NextResponse.json(
      { error: err.message || 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
