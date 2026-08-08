/* eslint-disable @typescript-eslint/no-explicit-any */

export async function generateEmbedding(text: string): Promise<number[]> {
  const { pipeline } = await import("@xenova/transformers")
  const extractor = await pipeline("feature-extraction", "Supabase/gte-small")
  const output = await extractor(text, { pooling: "mean", normalize: true })
  return Array.from(output.data) as number[]
}

export function buildUserProfileText(analysis: Record<string, unknown>, quiz: Record<string, unknown>): string {
  const parts: string[] = []

  if (analysis.primary_condition) {
    parts.push(`Primary skin condition: ${analysis.primary_condition}`)
  }
  if (analysis.secondary_conditions && Array.isArray(analysis.secondary_conditions)) {
    parts.push(`Secondary conditions: ${(analysis.secondary_conditions as string[]).join(", ")}`)
  }
  if (analysis.severity) {
    parts.push(`Severity: ${analysis.severity}`)
  }
  if (analysis.skin_type) {
    parts.push(`Skin type: ${analysis.skin_type}`)
  }
  if (analysis.key_ingredients_needed && Array.isArray(analysis.key_ingredients_needed)) {
    parts.push(`Key ingredients needed: ${(analysis.key_ingredients_needed as string[]).join(", ")}`)
  }
  if (analysis.ingredients_to_avoid && Array.isArray(analysis.ingredients_to_avoid)) {
    parts.push(`Ingredients to avoid: ${(analysis.ingredients_to_avoid as string[]).join(", ")}`)
  }
  if (analysis.hair_type_detected) {
    parts.push(`Hair type: ${analysis.hair_type_detected}`)
  }
  if (analysis.damage_level) {
    parts.push(`Hair damage level: ${analysis.damage_level}`)
  }
  if (analysis.scalp_condition) {
    parts.push(`Scalp condition: ${analysis.scalp_condition}`)
  }

  if (quiz.skin_type) {
    parts.push(`Self-reported skin type: ${quiz.skin_type}`)
  }
  if (quiz.concerns && Array.isArray(quiz.concerns)) {
    parts.push(`User concerns: ${(quiz.concerns as string[]).join(", ")}`)
  }
  if (quiz.city) {
    parts.push(`City: ${quiz.city}`)
  }
  if (quiz.age) {
    parts.push(`Age: ${quiz.age}`)
  }
  if (quiz.budget) {
    parts.push(`Budget preference: ${quiz.budget}`)
  }

  return parts.join(". ")
}
