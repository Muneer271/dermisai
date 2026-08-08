import { NextRequest, NextResponse } from "next/server"
import { generateRoutine } from "@/lib/routine/generator"
import { getClimateContext } from "@/lib/climate/fetch"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = user.id

    // Get latest skin analysis
    const { data: latestAnalysis } = await supabase
      .from("skin_analyses")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single()

    if (!latestAnalysis) {
      return NextResponse.json({ error: "No skin analysis found. Please analyze your skin first." }, { status: 404 })
    }

    const analysisData = latestAnalysis.full_analysis_json || latestAnalysis

    // Get user profile for city
    const { data: profile } = await supabase
      .from("profiles")
      .select("city, skin_goals")
      .eq("id", userId)
      .single()

    // Get climate context
    const climate = profile?.city ? await getClimateContext(profile.city) : null

    // Generate routines
    const routines = generateRoutine(analysisData, climate, { skin_goals: profile?.skin_goals || [] })

    // Deactivate old routines
    await supabase
      .from("routines")
      .update({ is_active: false })
      .eq("user_id", userId)

    // Insert new routines
    const insertedRoutines: Array<Record<string, unknown>> = []
    for (const routine of routines) {
      const { data, error } = await supabase
        .from("routines")
        .insert({
          user_id: userId,
          routine_type: routine.routine_type,
          steps: routine.steps,
          climate_data: climate,
          is_active: true,
          generated_for_analysis_id: latestAnalysis.id,
        })
        .select()
        .single()

      if (data) insertedRoutines.push(data)
      if (error) console.error("Routine insert error:", error)
    }

    return NextResponse.json({ success: true, routines: insertedRoutines })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate routine"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
