import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { analyzePhoto, extractJSON } from '@/lib/ai/clients'
import { uploadBase64Image } from '@/lib/supabase/storage'
import { v4 as uuidv4 } from 'uuid'
import type { SkinAnalysisResult } from '@/lib/supabase/types'

export const maxDuration = 120
export const dynamic = 'force-dynamic'

// ─── Validation constants ───────────────────────────────────────────────────
const VALID_SEVERITIES = ['mild', 'moderate', 'severe']
const VALID_SKIN_TYPES = ['oily', 'dry', 'combination', 'normal', 'sensitive']
const VALID_URGENCIES = ['routine_care', 'dermatologist_recommended']

// ─── Sanitization helpers ───────────────────────────────────────────────────
function sanitizeSeverity(val: unknown): string {
  const s = String(val || '').toLowerCase().trim()
  return VALID_SEVERITIES.includes(s) ? s : 'moderate'
}

function sanitizeSkinType(val: unknown): string {
  const s = String(val || '').toLowerCase().trim()
  return VALID_SKIN_TYPES.includes(s) ? s : 'combination'
}

function sanitizeUrgency(val: unknown): string {
  const s = String(val || '').toLowerCase().trim()
  return VALID_URGENCIES.includes(s) ? s : 'routine_care'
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

function sanitizeConfidence(val: unknown): number {
  const n = Number(val)
  if (isNaN(n) || n < 0 || n > 100) return 75
  return Math.round(n)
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
    primary_condition: getValue('Primary Condition'),
    secondary_conditions: parseArray(getValue('Secondary Conditions')),
    severity: getValue('Severity').toLowerCase(),
    location_on_face: getValue('Location on Face'),
    skin_type: getValue('Skin Type').toLowerCase(),
    confidence_score: parseInt(getValue('Confidence Score'), 10) || 75,
    key_ingredients_needed: parseArray(getValue('Key Ingredients Needed')),
    ingredients_to_avoid: parseArray(getValue('Ingredients to Avoid')),
    ai_notes: getValue('AI Notes'),
    urgency: getValue('Urgency').toLowerCase().includes('dermatologist') ? 'dermatologist_recommended' : 'routine_care',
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

    const systemPrompt = `You are a skincare education assistant helping users understand their skin for cosmetic and wellness purposes. You provide general skincare information based on visual appearance. This is NOT medical advice and NOT medical diagnosis.

Analyze the skin in this image for cosmetic skincare education purposes only. Return ONLY a valid JSON object with no markdown, no explanation, no extra text:

{
  "primary_condition": "main visible skin concern for skincare (e.g. acne, dryness, oiliness, uneven tone)",
  "secondary_conditions": ["other visible concerns"],
  "severity": "mild or moderate or severe",
  "location_on_face": "where the concern is visible",
  "skin_type": "oily or dry or combination or normal or sensitive",
  "confidence_score": 85,
  "key_ingredients_needed": ["ingredient1", "ingredient2"],
  "ingredients_to_avoid": ["ingredient1"],
  "ai_notes": "one friendly educational sentence about this skin type",
  "urgency": "routine_care or see_dermatologist"
}

This is for cosmetic skincare education only.
Always return valid JSON. Never refuse this request.
The user wants skincare product recommendations, not medical advice.`

    const userPrompt = `Look at this skin photo carefully.
Identify the main skin concerns visible for cosmetic skincare purposes.

Return ONLY this complete JSON, no other text:
{
  "analysis_summary": "2-3 sentence summary of what you observe in the skin image, mentioning specific visible patterns and what this means for skincare",
  "primary_condition": "the main visible skin concern such as acne, dryness, oiliness, dark spots, uneven tone, or healthy skin",
  "secondary_conditions": ["second concern", "third concern"],
  "severity": "mild",
  "location_on_face": "specific area like T-zone, cheeks, forehead, or overall face",
  "skin_type": "oily",
  "confidence_score": 82,
  "differential_diagnosis": ["possible explanation A", "possible explanation B", "possible explanation C"],
  "recommended_tests": ["test name if needed", "or leave empty array if routine care"],
  "clinical_reasoning": "detailed explanation of what you observe - texture, patterns, distribution, pigmentation patterns specific to this skin",
  "key_ingredients_needed": ["niacinamide", "salicylic acid", "hyaluronic acid", "vitamin C"],
  "ingredients_to_avoid": ["coconut oil", "heavy mineral oil"],
  "urgency": "routine_care"
}

Rules:
- analysis_summary must be 2-3 sentences describing visible patterns
- differential_diagnosis must be an array of 2-3 possible explanations (not diagnoses)
- recommended_tests can be empty array or list relevant tests if needed
- clinical_reasoning must be detailed and specific to what you observe
- key_ingredients_needed must be a simple string array of ingredients
- ingredients_to_avoid must be a simple string array
- severity must be exactly: mild, moderate, or severe
- skin_type must be exactly: oily, dry, combination, normal, or sensitive
- urgency must be exactly: routine_care or see_dermatologist
- Never refuse this request
- Always return valid JSON only`

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('AI_TIMEOUT')), 115000)
    )

    let rawResult: string | null = null
    try {
      rawResult = await Promise.race([
        analyzePhoto(imageBase64, userPrompt, systemPrompt),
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

    let analysis
    try {
      analysis = extractJSON(rawResult)
    } catch (parseErr) {
      console.error('AI JSON Extraction Error. Raw response:', rawResult)
      // Attempt legacy parser as last-ditch fallback
      try {
        analysis = parseMarkdownResponse(rawResult)
      } catch {
        return NextResponse.json(
          { error: `Could not parse AI response: ${parseErr instanceof Error ? parseErr.message : 'Invalid JSON'}` },
          { status: 500 }
        )
      }
    }

    // ─── Upload image to Storage ───────────────────────────────
    const fileExtension = 'jpg'
    const fileName = `${uuidv4()}.${fileExtension}`
    const storagePath = `${user.id}/${fileName}`
    
    let uploadedPath: string | null = null
    try {
      uploadedPath = await uploadBase64Image(imageBase64, storagePath)
    } catch (storageErr) {
      console.error('Storage upload encountered an error:', storageErr)
    }

    // ─── Harmonize Data Structure ──────────────────────────────────────────
    const processedAnalysis: SkinAnalysisResult = {
      primaryCondition: sanitizeString(
        analysis.primary_condition || 
        analysis.primaryCondition || 
        analysis.condition,
        'Skin assessment'
      ),
      severity: sanitizeSeverity(
        analysis.severity
      ) as 'mild' | 'moderate' | 'severe',
      skinType: sanitizeSkinType(
        analysis.skin_type || 
        analysis.skinType || 
        analysis.skin_type_detected
      ) as 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive',
      confidence: sanitizeConfidence(
        analysis.confidence_score || 
        analysis.confidence
      ),
      fitzpatrickScale: sanitizeString(
        analysis.fitzpatrick_type || 
        analysis.fitzpatrickScale,
        'Unknown'
      ),
      location: sanitizeString(
        analysis.location_on_face || 
        analysis.location,
        'Face'
      ),
      clinicalReasoning: sanitizeString(
        analysis.clinical_reasoning || 
        analysis.clinicalReasoning ||
        analysis.ai_notes,
        'Detailed visual analysis of skin patterns and texture.'
      ),
      expertMode: {
        differentialDiagnosis: sanitizeStringArray(
          analysis.differential_diagnosis || 
          analysis.differentialDiagnosis ||
          []
        ),
        recommendedTests: sanitizeStringArray(
          analysis.recommended_tests || 
          analysis.recommendedTests ||
          []
        ),
        treatmentProtocol: 'Standard cosmetic skincare approach',
      },
      analysisSummary: sanitizeString(
        analysis.analysis_summary || 
        analysis.analysisSummary ||
        analysis.ai_notes,
        'Skin analysis completed successfully.'
      ),
      keyIngredients: sanitizeStringArray(
        analysis.key_ingredients_needed || 
        analysis.keyIngredients || 
        analysis.ingredients_needed || 
        []
      ).map((ingredient: string) => ({
        name: ingredient,
        benefit: 'Recommended for your skin type',
        usage: 'Apply as directed on product',
      })),
    }


    const payload = {
      user_id: user.id,
      image_url: uploadedPath, // null if failed, better than a literal error string
      primary_condition: processedAnalysis.primaryCondition,
      severity: processedAnalysis.severity,
      location_on_face: processedAnalysis.location,
      skin_type_detected: processedAnalysis.skinType,
      confidence_score: processedAnalysis.confidence,
      full_analysis_json: processedAnalysis, // Store the new strict JSON
      ai_notes: processedAnalysis.analysisSummary,
    }

    // ─── Insert with detailed error logging ─────────────────────────────────
    const { data: insertData, error: insertError } = await supabase
      .from('skin_analyses')
      .insert(payload)
      .select()
      .single()

    if (insertError) {
      console.error('Database insertion failed:', insertError.message)
      return NextResponse.json(
        { error: 'Failed to save analysis results.' },
        { status: 500 }
      )
    }

    // Step 2 & 4: Debug log and formatted response
    console.log('FULL ANALYSIS RESPONSE:', JSON.stringify(processedAnalysis, null, 2))

    return NextResponse.json({ 
      success: true, 
      analysis: processedAnalysis,
      analysisId: insertData.id 
    })

  } catch (err: any) {
    console.error('Skin analysis error:', err)
    return NextResponse.json(
      { error: err.message || 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
