import OpenAI from "openai"
import type { SkinAnalysisResult } from "@/lib/supabase/types"

const nvidiaClient = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY || "",
})

export async function analyzeSkin(imageBase64: string): Promise<SkinAnalysisResult> {
  const response = await nvidiaClient.chat.completions.create({
    model: "meta/llama-3.2-11b-vision-instruct",
    messages: [
      {
        role: "system",
        content: `You are an expert dermatologist analyzing a skin photo. Respond ONLY with valid JSON matching this exact schema:
{
  "primary_condition": "string",
  "secondary_conditions": ["string"],
  "severity": "mild" | "moderate" | "severe",
  "location_on_face": "string",
  "skin_type": "oily" | "dry" | "combination" | "normal" | "sensitive",
  "confidence_score": number (0-1),
  "key_ingredients_needed": ["string"],
  "ingredients_to_avoid": ["string"],
  "ai_notes": "string",
  "urgency": "routine_care" | "dermatologist_recommended"
}
Consider Indian skin tones, common concerns like hyperpigmentation, acne marks, and tanning. Be specific about ingredient recommendations.`,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze this skin photo and return your assessment as JSON.",
          },
          {
            type: "image_url",
            image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
          },
        ],
      },
    ],
    temperature: 0.1,
    max_tokens: 512,
  })

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error("No response from NVIDIA API")

  const jsonMatch = content.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error(`Could not parse JSON from response: ${content.substring(0, 200)}`)

  try {
    const parsed = JSON.parse(jsonMatch[0]) as SkinAnalysisResult
    return parsed
  } catch (parseError) {
    throw new Error(`Invalid JSON: ${jsonMatch[0].substring(0, 300)}`)
  }
}

export async function analyzeHair(imageBase64: string): Promise<Record<string, unknown>> {
  const response = await nvidiaClient.chat.completions.create({
    model: "meta/llama-3.2-11b-vision-instruct",
    messages: [
      {
        role: "system",
        content: `You are an expert trichologist analyzing a hair/scalp photo. Respond ONLY with valid JSON matching this exact schema:
{
  "hair_type_detected": "string",
  "damage_level": "none" | "mild" | "moderate" | "severe",
  "scalp_condition": "string",
  "density": "thin" | "medium" | "thick",
  "primary_concerns": ["string"],
  "full_analysis_json": {},
  "ai_notes": "string"
}
Consider Indian hair types, common concerns like frizz, dandruff, and hair fall due to hard water.`,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze this hair/scalp photo and return your assessment as JSON.",
          },
          {
            type: "image_url",
            image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
          },
        ],
      },
    ],
    temperature: 0.1,
    max_tokens: 512,
  })

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error("No response from NVIDIA API")

  const jsonMatch = content.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error("Could not parse JSON from response")

  return JSON.parse(jsonMatch[0])
}
