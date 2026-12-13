import type { Metadata } from "next";
import { LumenWeather } from "@/components/lumen-weather";

export const metadata: Metadata = {
  title: "Lumen Weather — Galaxy × Lumen OS",
  description: "Live city weather, hourly outlook, and 7-day forecast.",
};

export default function WeatherPage() {
  return <LumenWeather />;
}
