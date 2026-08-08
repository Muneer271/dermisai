type SubscriptionTier = "free" | "premium"
type Feature = "skin_analysis" | "hair_analysis" | "routine" | "scanner" | "dupe" | "journey" | "chat" | "shop"

interface FeatureAccessResult {
  allowed: boolean
  reason: string
}

const FEATURE_GATES: Record<Feature, SubscriptionTier[]> = {
  skin_analysis: ["free", "premium"],
  hair_analysis: ["free", "premium"],
  routine: ["free", "premium"],
  scanner: ["free", "premium"],
  dupe: ["free", "premium"],
  journey: ["free", "premium"],
  chat: ["free", "premium"],
  shop: ["free", "premium"],
}

const DAILY_LIMITS: Record<string, number> = {
  "free_skin_analysis": 3,
  "free_hair_analysis": 3,
  "free_chat": 10,
  "premium_skin_analysis": -1,
  "premium_hair_analysis": -1,
  "premium_chat": -1,
}

export function checkFeatureAccess(
  subscriptionTier: SubscriptionTier,
  feature: Feature
): FeatureAccessResult {
  const allowedTiers = FEATURE_GATES[feature]
  if (!allowedTiers) {
    return { allowed: false, reason: "Feature not found" }
  }

  if (allowedTiers.includes(subscriptionTier)) {
    return { allowed: true, reason: "Access granted" }
  }

  return {
    allowed: false,
    reason: `Upgrade to ${allowedTiers[0]} to access ${feature}`,
  }
}

export function getDailyLimit(tier: SubscriptionTier, feature: string): number {
  const key = `${tier}_${feature}`
  return DAILY_LIMITS[key] ?? 0
}
