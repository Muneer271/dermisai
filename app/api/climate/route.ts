import { NextRequest, NextResponse } from "next/server"
import { getClimateContext } from "@/lib/climate/fetch"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const city = searchParams.get("city") || "Mumbai"

    const climate = await getClimateContext(city)

    return NextResponse.json(climate)
  } catch (error: unknown) {
    console.error("Climate fetch error:", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Failed to fetch climate data. Please try again later." }, { status: 500 })
  }
}
