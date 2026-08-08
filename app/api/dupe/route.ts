import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { product_name } = body

    if (!product_name || typeof product_name !== "string") {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: expensiveProduct } = await supabase
      .from("products")
      .select("*")
      .ilike("name", `%${product_name}%`)
      .order("price", { ascending: false })
      .limit(1)
      .single()

    if (!expensiveProduct) {
      return NextResponse.json({ dupes: [] })
    }

    const { data: dupes } = await supabase
      .from("products")
      .select("*")
      .eq("is_indian_brand", true)
      .eq("is_budget_alternative", true)
      .lt("price", expensiveProduct.price)
      .overlaps("concerns", expensiveProduct.concerns || [])
      .limit(3)

    const formattedDupes = (dupes || []).map((dupe) => ({
      original: {
        name: expensiveProduct.name,
        brand: expensiveProduct.brand || "Unknown",
        price: expensiveProduct.price || 0,
        currency: expensiveProduct.currency || "INR",
        concerns: expensiveProduct.concerns || [],
      },
      dupe: {
        name: dupe.name,
        brand: dupe.brand || "Unknown",
        price: dupe.price || 0,
        currency: dupe.currency || "INR",
        concerns: dupe.concerns || [],
        is_indian_brand: dupe.is_indian_brand,
      },
    }))

    return NextResponse.json({ dupes: formattedDupes })
  } catch (error: unknown) {
    console.error("Dupe search error:", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Failed to perform product search. Please try again." }, { status: 500 })
  }
}
