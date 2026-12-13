export const UNIT_DEFINITIONS = {
  m: { group: "length", label: "Meters", toBase: (x: number) => x, fromBase: (x: number) => x },
  km: { group: "length", label: "Kilometers", toBase: (x: number) => x * 1000, fromBase: (x: number) => x / 1000 },
  mi: { group: "length", label: "Miles", toBase: (x: number) => x * 1609.344, fromBase: (x: number) => x / 1609.344 },
  ft: { group: "length", label: "Feet", toBase: (x: number) => x * 0.3048, fromBase: (x: number) => x / 0.3048 },
  kg: { group: "mass", label: "Kilograms", toBase: (x: number) => x, fromBase: (x: number) => x },
  g: { group: "mass", label: "Grams", toBase: (x: number) => x / 1000, fromBase: (x: number) => x * 1000 },
  lb: { group: "mass", label: "Pounds", toBase: (x: number) => x * 0.45359237, fromBase: (x: number) => x / 0.45359237 },
  "°C": { group: "temp", label: "Celsius", toBase: (x: number) => x, fromBase: (x: number) => x },
  "°F": { group: "temp", label: "Fahrenheit", toBase: (x: number) => (x - 32) * 5 / 9, fromBase: (x: number) => x * 9 / 5 + 32 },
  L: { group: "volume", label: "Liters", toBase: (x: number) => x, fromBase: (x: number) => x },
  mL: { group: "volume", label: "Milliliters", toBase: (x: number) => x / 1000, fromBase: (x: number) => x * 1000 },
  gal: { group: "volume", label: "US gallons", toBase: (x: number) => x * 3.785411784, fromBase: (x: number) => x / 3.785411784 },
} as const;

export type Unit = keyof typeof UNIT_DEFINITIONS;
export function convertUnit(value: number, from: Unit, to: Unit): number {
  if (!Number.isFinite(value)) throw new Error("Enter a finite numeric value.");
  const source = UNIT_DEFINITIONS[from], target = UNIT_DEFINITIONS[to];
  if (!source || !target || source.group !== target.group) throw new Error("Choose units from the same category.");
  const converted = target.fromBase(source.toBase(value));
  if (!Number.isFinite(converted)) throw new Error("This conversion is outside the supported numeric range.");
  return converted;
}
