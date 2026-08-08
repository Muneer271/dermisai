import OpenAI from 'openai'

const nvidia = new OpenAI({
  baseURL: 'https://integrate.api.nvidia.com/v1',
  apiKey: process.env.NVIDIA_API_KEY,
})

// Vision models to try in order of preference
const VISION_MODELS = [
  'meta/llama-3.2-11b-vision-instruct',
  'meta/llama-3.2-90b-vision-instruct',
]

// 1. Photo analysis - fast vision model
export async function analyzePhoto(imageBase64: string, userPrompt: string, systemPrompt?: string) {
  // Detect mime type and clean base64
  let mimeType = 'image/jpeg'
  let cleanBase64 = imageBase64
  if (imageBase64.startsWith('data:')) {
    const match = imageBase64.match(/^data:([^;]+);base64,(.*)$/)
    if (match) {
      mimeType = match[1]
      cleanBase64 = match[2]
    }
  }

  // Try each vision model until one works
  let lastError: Error | null = null

  for (const model of VISION_MODELS) {
    try {
      const messages: any[] = []
      
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt })
      }
      
      messages.push({
        role: 'user',
        content: [
          { type: 'text', text: userPrompt },
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${cleanBase64}` }
          }
        ]
      })

      const response = await nvidia.chat.completions.create({
        model,
        messages,
        temperature: 0.1, // Lower temperature for more consistent medical/classification output
        max_tokens: 1024,
      })
      const content = response.choices[0].message.content
      if (!content) throw new Error('Empty response from AI')
      return content
    } catch (err) {
      lastError = err as Error
      console.error(`Error with model ${model}:`, (err as Error).message)
      // If the error says model not found or not accessible, try next
      const msg = (err as Error).message || ''
      if (!msg.includes('model') && !msg.includes('not found') && !msg.includes('404') && !msg.includes('403')) {
        // If it's a different error (like rate limit or image format), don't try other models
        break
      }
    }
  }

  // All models failed
  throw new Error(`Vision analysis failed: ${lastError?.message || 'No vision model available'}`)
}

/**
 * Resiliently extracts JSON from an AI response, stripping markdown fences
 * and handling potential preamble text.
 */
export function extractJSON(text: string) {
  try {
    // 1. Try direct parse first
    return JSON.parse(text)
  } catch {
    try {
      // 2. Try stripping markdown fences
      const cleaned = text.replace(/```json|```/g, '').trim()
      return JSON.parse(cleaned)
    } catch {
      // 3. Try finding the first '{' and last '}'
      const start = text.indexOf('{')
      const end = text.lastIndexOf('}')
      if (start !== -1 && end !== -1 && end > start) {
        const jsonStr = text.substring(start, end + 1)
        try {
          return JSON.parse(jsonStr)
        } catch (e) {
          throw new Error('Could not find a valid JSON object in AI response')
        }
      }
      throw new Error('AI response did not contain JSON tags or boundaries')
    }
  }
}

// 2. Deep report generation - Kimi K2.5 thinking mode
export async function generateReport(
  analysisData: string,
  userProfile: string
) {
  const response = await nvidia.chat.completions.create({
    model: 'moonshotai/kimi-k2.5',
    messages: [
      {
        role: 'system',
        content: 'You are a professional skincare consultant and AI skin health expert specializing in South Asian and Indian skin tones. Your goal is to provide informational insights and educational guidance. You are NOT a doctor and do NOT provide medical diagnoses. Always return valid JSON only, no markdown.'
      },
      {
        role: 'user',
        content: `User profile: ${userProfile}
Analysis data: ${analysisData}

Generate a detailed skin report as JSON:
{
  "summary": "2 sentence plain English summary",
  "condition_explanation": "what this condition means for Indian skin",
  "severity_reason": "why you rated it this severity",
  "four_week_plan": [
    { "week": 1, "focus": "", "actions": [] },
    { "week": 2, "focus": "", "actions": [] },
    { "week": 3, "focus": "", "actions": [] },
    { "week": 4, "focus": "", "actions": [] }
  ],
  "top_ingredients": [],
  "ingredients_to_avoid": [],
  "lifestyle_tips": [],
  "indian_products_recommended": []
}`
      }
    ],
    temperature: 1.0,
    max_tokens: 4096,
  })
  return response.choices[0].message.content
}

// 3. Chat assistant - Kimi K2.5 instant mode
export async function chatReply(
  messages: Array<{role: string, content: string}>,
  systemPrompt: string
) {
  const response = await nvidia.chat.completions.create({
    model: 'moonshotai/kimi-k2.5',
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages
    ] as any,
    temperature: 0.6,
    max_tokens: 1024,
  })
  return response.choices[0].message.content
}

// 3b. Chat assistant - streaming version
export async function chatReplyStream(
  messages: Array<{role: string, content: string}>,
  systemPrompt: string
) {
  const stream = await nvidia.chat.completions.create({
    model: 'moonshotai/kimi-k2.5',
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages
    ] as any,
    temperature: 0.6,
    max_tokens: 600,
    stream: true,
  })
  return stream
}
