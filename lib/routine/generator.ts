import type { SkinAnalysisResult, ClimateContext } from "@/lib/supabase/types"

interface RoutineStep {
  order: number
  product_name: string
  instruction: string
  amount?: string
  wait_time?: string
  notes?: string
}

interface Routine {
  routine_type: "skin_am" | "skin_pm" | "hair_weekly" | "hair_monthly"
  steps: RoutineStep[]
}

const ROUTINE_MAP: Record<string, { am: RoutineStep[]; pm: RoutineStep[] }> = {
  acne: {
    am: [
      { order: 1, product_name: "Gentle Gel Cleanser", instruction: "Cleanse with lukewarm water", amount: "Pea-sized", wait_time: "30 sec" },
      { order: 2, product_name: "Niacinamide 10% Serum", instruction: "Apply on damp skin", amount: "2-3 drops" },
      { order: 3, product_name: "Oil-Free Moisturizer", instruction: "Light layer", amount: "Pea-sized" },
      { order: 4, product_name: "SPF 50 Sunscreen", instruction: "Apply generously, reapply every 2 hours", amount: "Two-finger rule" },
    ],
    pm: [
      { order: 1, product_name: "Micellar Water", instruction: "First cleanse to remove sunscreen", amount: "Cotton pad" },
      { order: 2, product_name: "Salicylic Acid Cleanser", instruction: "Massage gently, leave on for 60 sec", amount: "Pea-sized", wait_time: "60 sec" },
      { order: 3, product_name: "Benzoyl Peroxide 2.5% Spot Treatment", instruction: "Apply only on active breakouts", amount: "Dot on spots" },
      { order: 4, product_name: "Lightweight Gel Moisturizer", instruction: "Hydrate without clogging pores", amount: "Pea-sized" },
    ],
  },
  hyperpigmentation: {
    am: [
      { order: 1, product_name: "Gentle Cream Cleanser", instruction: "Cleanse gently", amount: "Pea-sized" },
      { order: 2, product_name: "Vitamin C 15% Serum", instruction: "Apply on clean dry skin", amount: "3-4 drops" },
      { order: 3, product_name: "Alpha Arbutin Serum", instruction: "Layer over Vitamin C", amount: "2-3 drops" },
      { order: 4, product_name: "Moisturizer with Ceramides", instruction: "Lock in serums", amount: "Pea-sized" },
      { order: 5, product_name: "SPF 50 PA++++ Sunscreen", instruction: "Critical for pigmentation - reapply every 2 hours", amount: "Two-finger rule" },
    ],
    pm: [
      { order: 1, product_name: "Oil Cleanser", instruction: "First cleanse", amount: "Coin-sized" },
      { order: 2, product_name: "Gentle Cleanser", instruction: "Second cleanse", amount: "Pea-sized" },
      { order: 3, product_name: "Kojic Acid or Azelaic Acid Serum", instruction: "Apply on pigmented areas", amount: "2-3 drops" },
      { order: 4, product_name: "Niacinamide Moisturizer", instruction: "Hydrate and brighten", amount: "Pea-sized" },
    ],
  },
  dryness: {
    am: [
      { order: 1, product_name: "Cream Cleanser", instruction: "No water rinse needed if very dry", amount: "Coin-sized" },
      { order: 2, product_name: "Hyaluronic Acid Serum", instruction: "Apply on damp skin", amount: "2-3 drops" },
      { order: 3, product_name: "Rich Ceramide Moisturizer", instruction: "Apply while skin is still damp", amount: "Generous amount" },
      { order: 4, product_name: "SPF 30 Moisturizing Sunscreen", instruction: "Hydrating SPF formula", amount: "Two-finger rule" },
    ],
    pm: [
      { order: 1, product_name: "Cleansing Balm", instruction: "Melt away the day", amount: "Coin-sized" },
      { order: 2, product_name: "Hydrating Milk Cleanser", instruction: "Gentle second cleanse", amount: "Coin-sized" },
      { order: 3, product_name: "Squalane Oil", instruction: "Press into damp skin", amount: "3-4 drops" },
      { order: 4, product_name: "Overnight Sleeping Mask", instruction: "Thick layer as last step", amount: "Generous", notes: "Use 2-3 times per week" },
    ],
  },
}

const HAIR_ROUTINES: Record<string, RoutineStep[]> = {
  dandruff: [
    { order: 1, product_name: "Ketoconazole 2% Shampoo", instruction: "Apply to scalp, leave for 5 min", wait_time: "5 min", notes: "Use 2x per week" },
    { order: 2, product_name: "Mild Sulfate-Free Conditioner", instruction: "Apply only on lengths", amount: "Coin-sized" },
    { order: 3, product_name: "Tea Tree Scalp Serum", instruction: "Apply on scalp after wash", amount: "3-4 drops" },
  ],
  hair_fall: [
    { order: 1, product_name: "Biotin Shampoo", instruction: "Gentle cleanse", amount: "Coin-sized" },
    { order: 2, product_name: "Redensyl Serum", instruction: "Apply on scalp partings", amount: "1ml" },
    { order: 3, product_name: "Coconut Oil Pre-Wash", instruction: "Apply 1 hour before wash", notes: "Use once weekly" },
  ],
  frizz: [
    { order: 1, product_name: "Sulfate-Free Shampoo", instruction: "Focus on scalp only", amount: "Coin-sized" },
    { order: 2, product_name: "Argan Oil Hair Mask", instruction: "Apply mid-lengths to ends", wait_time: "15 min", notes: "Use weekly" },
    { order: 3, product_name: "Leave-In Conditioner", instruction: "Apply on towel-dried hair", amount: "Coin-sized" },
    { order: 4, product_name: "Anti-Frizz Serum", instruction: "Apply on dry hair", amount: "1-2 drops" },
  ],
}

export function generateRoutine(
  analysis: Record<string, unknown>,
  climate: ClimateContext | null,
  quiz: Record<string, unknown>
): Routine[] {
  const routines: Routine[] = []
  const primaryCondition = (analysis.primary_condition as string)?.toLowerCase() || ""
  const skinType = (analysis.skin_type as string)?.toLowerCase() || ""

  let matchedKey = Object.keys(ROUTINE_MAP).find((key) => primaryCondition.includes(key))
  if (!matchedKey) {
    matchedKey = skinType.includes("dry") ? "dryness" : skinType.includes("oil") ? "acne" : "acne"
  }

  const routine = ROUTINE_MAP[matchedKey] || ROUTINE_MAP.acne
  const climateAdjustments = getClimateAdjustments(climate)

  routines.push({
    routine_type: "skin_am",
    steps: routine.am.map((step, i) => ({
      ...step,
      order: i + 1,
      notes: step.notes ? `${step.notes} ${climateAdjustments.am}`.trim() : climateAdjustments.am || undefined,
    })),
  })

  routines.push({
    routine_type: "skin_pm",
    steps: routine.pm.map((step, i) => ({
      ...step,
      order: i + 1,
      notes: step.notes ? `${step.notes} ${climateAdjustments.pm}`.trim() : climateAdjustments.pm || undefined,
    })),
  })

  const hairConcern = (analysis.primary_concerns as string[])?.[0]?.toLowerCase() || ""
  const matchedHairKey = Object.keys(HAIR_ROUTINES).find((key) => hairConcern.includes(key))
  if (matchedHairKey) {
    routines.push({
      routine_type: "hair_weekly",
      steps: HAIR_ROUTINES[matchedHairKey].map((step, i) => ({ ...step, order: i + 1 })),
    })
  }

  return routines
}

function getClimateAdjustments(climate: ClimateContext | null): { am: string; pm: string } {
  if (!climate) return { am: "", pm: "" }

  const adjustments: { am: string; pm: string } = { am: "", pm: "" }

  if (climate.temperature > 35) {
    adjustments.am = "High heat: Use lighter moisturizer, reapply sunscreen every 90 min."
    adjustments.pm = "High heat: Double cleanse thoroughly, consider aloe vera gel."
  }
  if (climate.humidity > 70) {
    adjustments.am += " High humidity: Skip heavy creams, use gel-based products."
  }
  if (climate.humidity < 30) {
    adjustments.am += " Low humidity: Layer hydrating products, use facial mist."
    adjustments.pm += " Low humidity: Add sleeping mask, use humidifier."
  }
  if (climate.aqi > 150) {
    adjustments.am += " Poor air quality: Apply antioxidant serum before sunscreen."
    adjustments.pm += " Poor air quality: Thorough double cleanse essential."
  }

  return adjustments
}
