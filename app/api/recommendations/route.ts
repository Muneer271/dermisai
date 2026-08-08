import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const isIndianBrand = searchParams.get("is_indian_brand")
    const isBudget = searchParams.get("is_budget_alternative")

    const supabase = await createClient()

    let query = supabase.from("products").select("*").limit(20)

    if (isIndianBrand === "true") {
      query = query.eq("is_indian_brand", true)
    }
    if (isBudget === "true") {
      query = query.eq("is_budget_alternative", true)
    }

    const { data: products, error } = await query

    if (error) throw error

    return NextResponse.json({ products: products || [] })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch recommendations"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
