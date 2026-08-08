import type { ClimateContext } from "@/lib/supabase/types"

export async function getClimateContext(city: string): Promise<ClimateContext> {
  const owmKey = process.env.OWM_API_KEY
  const waqiToken = process.env.WAQI_TOKEN

  let temperature = 28
  let humidity = 60
  let uvIndex = 5
  let condition = "clear"

  if (owmKey) {
    let weatherData: Record<string, unknown> | null = null
    try {
      const weatherRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${owmKey}&units=metric`
      )
      if (weatherRes.ok) {
        weatherData = await weatherRes.json() as Record<string, unknown>
        const main = weatherData.main as Record<string, number> | undefined
        const weather = weatherData.weather as Array<Record<string, string>> | undefined
        if (main) {
          temperature = Math.round(main.temp)
          humidity = main.humidity
        }
        if (weather?.[0]?.main) {
          condition = weather[0].main.toLowerCase()
        }
      }

      if (weatherData) {
        const coord = weatherData.coord as Record<string, number> | undefined
        if (coord) {
          const uvRes = await fetch(
            `https://api.openweathermap.org/data/2.5/uvi?lat=${coord.lat}&lon=${coord.lon}&appid=${owmKey}`
          )
          if (uvRes.ok) {
            const uvData = await uvRes.json() as Record<string, unknown>
            uvIndex = Math.round((uvData.value as number) * 10) / 10
          }
        }
      }
    } catch {
      // Use defaults
    }
  }

  let aqi = 50
  if (waqiToken) {
    try {
      const aqiRes = await fetch(
        `https://api.waqi.info/feed/${encodeURIComponent(city)}/?token=${waqiToken}`
      )
      if (aqiRes.ok) {
        const aqiData = await aqiRes.json() as Record<string, unknown>
        aqi = (aqiData.data as Record<string, unknown>)?.aqi as number || 50
        if (typeof aqi === "string") aqi = parseInt(aqi, 10) || 50
      }
    } catch {
      // Use default
    }
  }

  const routineWarnings: { type: string; message: string; severity: string }[] = []

  if (temperature > 35) {
    routineWarnings.push({
      type: "heat",
      message: "Extreme heat detected. Use lightweight gel moisturizers and reapply sunscreen every 90 minutes.",
      severity: "high",
    })
  }
  if (humidity > 75) {
    routineWarnings.push({
      type: "humidity",
      message: "Very high humidity. Skip heavy creams today, use blotting papers.",
      severity: "medium",
    })
  }
  if (humidity < 30) {
    routineWarnings.push({
      type: "dryness",
      message: "Very low humidity. Layer hydrating products and use a facial mist throughout the day.",
      severity: "medium",
    })
  }
  if (uvIndex > 7) {
    routineWarnings.push({
      type: "uv",
      message: "Very high UV index. SPF 50+ is mandatory. Avoid direct sun between 10am-4pm.",
      severity: "high",
    })
  }
  if (aqi > 150) {
    routineWarnings.push({
      type: "pollution",
      message: "Poor air quality. Use antioxidant serum in AM and double cleanse in PM.",
      severity: "high",
    })
  }

  return {
    city,
    temperature,
    humidity,
    uv_index: uvIndex,
    aqi,
    condition,
    routine_warnings: routineWarnings,
  }
}
