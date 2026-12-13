"use client";

import { useCallback, useEffect, useState } from "react";
import { useGalaxy } from "./galaxy-provider";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

interface WeatherData {
  city: string;
  region: string;
  country: string;
  timezone: string;
  current: {
    tempC: number;
    feelsC: number;
    humidity: number;
    windKmh: number;
    isDay: boolean;
    label: string;
    icon: string;
  };
  hourly: Array<{ time: string; tempC: number; icon: string }>;
  daily: Array<{ date: string; maxC: number; minC: number; rainPct: number; label: string; icon: string }>;
}

export function LumenWeather() {
  const { state, update, notify } = useGalaxy();
  const unit = state.weatherUnit || "F";
  const cities = state.weatherCities?.length ? state.weatherCities : ["New York", "Tokyo", "London"];
  const [query, setQuery] = useState("");
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fmt = (c: number) => (unit === "C" ? `${Math.round(c)}°C` : `${Math.round((c * 9) / 5 + 32)}°F`);

  const fetchCity = useCallback(async (city: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "City not found");
      setData(json as WeatherData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load weather.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { void fetchCity(cities[0] || "New York"); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isSaved = data ? cities.some((c) => c.toLowerCase() === data.city.toLowerCase()) : false;

  const toggleSaveCity = () => {
    if (!data) return;
    if (isSaved) {
      update({ weatherCities: cities.filter((c) => c.toLowerCase() !== data.city.toLowerCase()) });
      notify(`Removed ${data.city}`);
    } else {
      update({ weatherCities: [data.city, ...cities].slice(0, 10) });
      notify(`Pinned ${data.city} to Weather`);
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div>
            <h1>Lumen Weather</h1>
            <p className="page-subtitle">Live conditions, hourly preview &amp; 7-day forecast powered by Open-Meteo.</p>
          </div>
          <div className="segmented-control" role="group" aria-label="Temperature unit">
            <button type="button" className={unit === "F" ? "selected" : ""} onClick={() => update({ weatherUnit: "F" })}>°F</button>
            <button type="button" className={unit === "C" ? "selected" : ""} onClick={() => update({ weatherUnit: "C" })}>°C</button>
          </div>
        </header>

        <div className="clean-toolbar">
          <form
            style={{ display: "flex", gap: 8, flex: 1, minWidth: 240 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) void fetchCity(query.trim());
            }}
          >
            <label className="search-box" style={{ flex: 1, width: "auto" }}>
              <Icon name="search" size={15} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search city (e.g. Tokyo, Paris, Los Angeles)…" aria-label="Search city" />
            </label>
            <button type="submit" className="btn primary" disabled={loading}>Search</button>
          </form>
          <div className="filter-row">
            {cities.map((c) => (
              <button key={c} type="button" className={`cat-chip ${data?.city.toLowerCase() === c.toLowerCase() ? "active" : ""}`} onClick={() => void fetchCity(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="modal-error" role="alert" style={{ marginBottom: 14 }}>{error}</p>}

        {loading && !data ? (
          <div className="surface skeleton" style={{ height: 260 }} />
        ) : data ? (
          <div className="tweaks-stack">
            <section className="surface wx-hero">
              <div className="wx-hero-left">
                <p className="eyebrow">{[data.region, data.country].filter(Boolean).join(" · ") || data.timezone}</p>
                <h2>{data.city}</h2>
                <div className="wx-temp-row">
                  <span className="wx-emoji" aria-hidden="true">{data.current.icon}</span>
                  <strong className="wx-temp">{fmt(data.current.tempC)}</strong>
                </div>
                <p className="wx-cond">{data.current.label} · Feels like {fmt(data.current.feelsC)}</p>
              </div>
              <div className="wx-hero-right">
                <div className="wx-stat-grid">
                  <div><span>Humidity</span><strong>{data.current.humidity}%</strong></div>
                  <div><span>Wind</span><strong>{Math.round(data.current.windKmh)} km/h</strong></div>
                  <div><span>High / Low</span><strong>{fmt(data.daily[0]?.maxC ?? data.current.tempC)} / {fmt(data.daily[0]?.minC ?? data.current.tempC)}</strong></div>
                  <div><span>Rain Chance</span><strong>{data.daily[0]?.rainPct ?? 0}%</strong></div>
                </div>
                <button type="button" className="btn" onClick={toggleSaveCity} style={{ alignSelf: "flex-end" }}>
                  <Icon name="pin" size={13} /> {isSaved ? "Unpin city" : "Pin city"}
                </button>
              </div>
            </section>

            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="clock" size={15} /><h2>Next 12 Hours</h2></div>
              <div className="wx-hourly">
                {data.hourly.map((h) => (
                  <div key={h.time} className="wx-hour">
                    <span>{new Date(h.time).toLocaleTimeString([], { hour: "numeric" })}</span>
                    <i aria-hidden="true">{h.icon}</i>
                    <strong>{fmt(h.tempC)}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="surface studio-panel">
              <div className="studio-panel-head"><Icon name="cloud" size={15} /><h2>7-Day Forecast</h2></div>
              <div className="wx-daily">
                {data.daily.map((d) => (
                  <div key={d.date} className="wx-day">
                    <span className="wx-day-name">{new Date(`${d.date}T12:00:00`).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</span>
                    <span className="wx-day-icon" aria-hidden="true">{d.icon}</span>
                    <span className="wx-day-label">{d.label}</span>
                    <span className="wx-day-rain">💧 {d.rainPct}%</span>
                    <strong className="wx-day-temps">{fmt(d.maxC)} <span>/ {fmt(d.minC)}</span></strong>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}
      </main>
    </>
  );
}
