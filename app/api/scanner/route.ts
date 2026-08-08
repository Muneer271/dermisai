import { NextRequest, NextResponse } from "next/server"
import { analyzePhoto } from "@/lib/ai/clients"
import { createClient } from "@/lib/supabase/server"
import type { IngredientVerdict } from "@/lib/supabase/types"

const INGREDIENT_DATABASE: Record<string, { verdict: "safe" | "caution" | "avoid"; reason: string; safety_score: number }> = {
  "niacinamide": { verdict: "safe", reason: "Excellent for all skin types. Reduces pores, controls oil, brightens.", safety_score: 9 },
  "salicylic acid": { verdict: "caution", reason: "Great for acne but can be drying. Use 1-2x per week initially.", safety_score: 7 },
  "retinol": { verdict: "caution", reason: "Powerful anti-aging but causes initial purging. Start low concentration.", safety_score: 7 },
  "hyaluronic acid": { verdict: "safe", reason: "Universal hydrator. Safe for all skin types.", safety_score: 10 },
  "glycolic acid": { verdict: "caution", reason: "Effective exfoliant but increases sun sensitivity. Always use SPF.", safety_score: 6 },
  "benzoyl peroxide": { verdict: "caution", reason: "Effective for acne but very drying. Can bleach fabrics.", safety_score: 6 },
  "vitamin c": { verdict: "safe", reason: "Powerful antioxidant. Brightens skin and fades pigmentation.", safety_score: 9 },
  "alcohol denat": { verdict: "avoid", reason: "Drying alcohol. Strips natural oils and damages skin barrier.", safety_score: 2 },
  "fragrance": { verdict: "caution", reason: "Common irritant especially for sensitive skin. Patch test recommended.", safety_score: 4 },
  "parabens": { verdict: "caution", reason: "Preservative with debated safety. Generally safe in cosmetic concentrations.", safety_score: 5 },
  "sls": { verdict: "avoid", reason: "Harsh surfactant. Strips skin barrier and causes irritation.", safety_score: 2 },
  "sodium lauryl sulfate": { verdict: "avoid", reason: "Harsh surfactant. Strips skin barrier and causes irritation.", safety_score: 2 },
  "mineral oil": { verdict: "caution", reason: "Occlusive but can clog pores for acne-prone skin.", safety_score: 5 },
  "tea tree oil": { verdict: "caution", reason: "Natural antibacterial but can irritate sensitive skin. Dilute before use.", safety_score: 6 },
  "kojic acid": { verdict: "safe", reason: "Effective skin lightener. Good for hyperpigmentation in Indian skin.", safety_score: 8 },
  "alpha arbutin": { verdict: "safe", reason: "Gentle brightening agent. Safe for long-term use.", safety_score: 9 },
  "ceramides": { verdict: "safe", reason: "Restores skin barrier. Essential for all skin types.", safety_score: 10 },
  "squalane": { verdict: "safe", reason: "Lightweight moisturizer. Mimics natural skin oils.", safety_score: 10 },
  "zinc oxide": { verdict: "safe", reason: "Physical sunscreen filter. Gentle and effective.", safety_score: 9 },
  "titanium dioxide": { verdict: "safe", reason: "Physical sunscreen filter. May leave white cast on darker skin.", safety_score: 8 },
}

function checkIngredient(ingredient: string): IngredientVerdict {
  const match = Object.entries(INGREDIENT_DATABASE).find(([key]) =>
    ingredient.includes(key) || key.includes(ingredient)
  )

  if (match) {
    return {
      ingredient: ingredient.charAt(0).toUpperCase() + ingredient.slice(1),
      verdict: match[1].verdict,
      reason: match[1].reason,
      safety_score: match[1].safety_score,
    }
  }

  return {
    ingredient: ingredient.charAt(0).toUpperCase() + ingredient.slice(1),
    verdict: "unknown" as const,
    reason: "Not found in database",
    safety_score: null,
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized. Please sign in to scan products." }, { status: 401 })
    }

    const body = await request.json()
    const { mode, ingredients, imageBase64 } = body

    // Photo mode: extract ingredients from image using NVIDIA vision
    if (mode === "photo") {
      if (!imageBase64) {
        return NextResponse.json({ error: "Image is required for photo mode" }, { status: 400 })
      }

      const extractPrompt = `You are an OCR assistant analyzing a photo of a product's ingredient list. 
Extract ONLY the ingredient names as a comma-separated list. 
Do not include brand names, product names, or descriptions.
Return ONLY the comma-separated ingredient list, nothing else.`

      const rawResult = await analyzePhoto(imageBase64, extractPrompt)

      if (!rawResult) {
        return NextResponse.json({ error: "Could not extract ingredients from photo" }, { status: 500 })
      }

      // Clean up the response
      const cleaned = rawResult.replace(/```/g, '').replace(/Ingredients[:\s]*/gi, '').trim()
      const ingredientList = cleaned
        .split(/[,\n]+/)
        .map((i: string) => i.trim().toLowerCase())
        .filter((i: string) => i.length > 1)

      const verdicts = ingredientList.map(checkIngredient)
      return NextResponse.json({ verdicts, extractedIngredients: cleaned })
    }

    // Text mode: check pasted ingredients
    if (!ingredients || typeof ingredients !== "string") {
      return NextResponse.json({ error: "Ingredients string is required" }, { status: 400 })
    }

    const ingredientList = ingredients
      .split(/[,\n]+/)
      .map((i: string) => i.trim().toLowerCase())
      .filter((i: string) => i.length > 0)

    const verdicts = ingredientList.map(checkIngredient)
    return NextResponse.json({ verdicts })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Scan failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
