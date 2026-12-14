import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const cache = new Map<string, { data: unknown; expiresAt: number }>();

const WMO_CODES: Record<number, { label: string; icon: string }> = {
  0: { label: "Clear sky", icon: "☀️" },
  1: { label: "Mainly clear", icon: "🌤️" },
  2: { label: "Partly cloudy", icon: "⛅" },
  3: { label: "Overcast", icon: "☁️" },
  45: { label: "Foggy", icon: "🌫️" },
  48: { label: "Rime fog", icon: "🌫️" },
  51: { label: "Light drizzle", icon: "🌦️" },
  53: { label: "Drizzle", icon: "🌦️" },
  55: { label: "Heavy drizzle", icon: "🌧️" },
  61: { label: "Light rain", icon: "🌧️" },
  63: { label: "Rain", icon: "🌧️" },
  65: { label: "Heavy rain", icon: "⛈️" },
  71: { label: "Light snow", icon: "🌨️" },
  73: { label: "Snow", icon: "❄️" },
  75: { label: "Heavy snow", icon: "❄️" },
  80: { label: "Rain showers", icon: "🌦️" },
  81: { label: "Showers", icon: "🌧️" },
  82: { label: "Violent showers", icon: "⛈️" },
  95: { label: "Thunderstorm", icon: "⛈️" },
  96: { label: "Thunderstorm & hail", icon: "⛈️" },
  99: { label: "Severe storm", icon: "⛈️" },
};

export async function GET(request: NextRequest) {
  const city = (request.nextUrl.searchParams.get("city") || "New York").trim().slice(0, 60);
  const key = city.toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return NextResponse.json(hit.data, { headers: { "Cache-Control": "public, max-age=300", "Netlify-Vary": "query" } });
  }

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (!geoRes.ok) throw new Error("Geocoding failed");
    const geo = await geoRes.json();
    const loc = geo?.results?.[0];
    if (!loc) return NextResponse.json({ error: `City "${city}" not found.` }, { status: 404 });

    const wxUrl = new URL("https://api.open-meteo.com/v1/forecast");
    wxUrl.searchParams.set("latitude", String(loc.latitude));
    wxUrl.searchParams.set("longitude", String(loc.longitude));
    wxUrl.searchParams.set("current", "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day");
    wxUrl.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max");
    wxUrl.searchParams.set("hourly", "temperature_2m,weather_code");
    wxUrl.searchParams.set("forecast_days", "7");
    wxUrl.searchParams.set("timezone", "auto");

    const wxRes = await fetch(wxUrl.href, { signal: AbortSignal.timeout(7000) });
    if (!wxRes.ok) throw new Error("Forecast failed");
    const wx = await wxRes.json();
    const cur = wx.current || {};
    const info = WMO_CODES[cur.weather_code as number] || { label: "Fair", icon: "🌤️" };

    const daily = ((wx.daily?.time || []) as string[]).map((date: string, i: number) => {
      const code = wx.daily.weather_code?.[i] ?? 0;
      const dInfo = WMO_CODES[code] || { label: "Fair", icon: "🌤️" };
      return {
        date,
        maxC: Number(wx.daily.temperature_2m_max?.[i] ?? 0),
        minC: Number(wx.daily.temperature_2m_min?.[i] ?? 0),
        rainPct: Number(wx.daily.precipitation_probability_max?.[i] ?? 0),
        label: dInfo.label,
        icon: dInfo.icon,
      };
    });

    const hourly = ((wx.hourly?.time || []) as string[]).slice(0, 12).map((time: string, i: number) => {
      const code = wx.hourly.weather_code?.[i] ?? 0;
      return {
        time,
        tempC: Number(wx.hourly.temperature_2m?.[i] ?? 0),
        icon: (WMO_CODES[code] || { icon: "🌤️" }).icon,
      };
    });

    const payload = {
      city: loc.name,
      region: loc.admin1 || "",
      country: loc.country || "",
      timezone: wx.timezone || "UTC",
      current: {
        tempC: Number(cur.temperature_2m ?? 0),
        feelsC: Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
        humidity: Number(cur.relative_humidity_2m ?? 0),
        windKmh: Number(cur.wind_speed_10m ?? 0),
        isDay: Boolean(cur.is_day),
        label: info.label,
        icon: info.icon,
      },
      hourly,
      daily,
    };

    if (cache.size > 60) cache.clear();
    cache.set(key, { data: payload, expiresAt: Date.now() + 300_000 });
    return NextResponse.json(payload, { headers: { "Cache-Control": "public, max-age=300", "Netlify-Vary": "query" } });
  } catch {
    return NextResponse.json({ error: "Weather service is temporarily unavailable." }, { status: 502 });
  }
}
