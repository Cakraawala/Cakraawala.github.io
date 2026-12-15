/** Unit definitions for the unit converter. Each unit converts to/from a base unit. */

export type Category = "panjang" | "luas" | "volume" | "berat" | "suhu" | "kecepatan";

export interface Unit {
  key: string;
  label: string;
  symbol: string;
  /** value in this unit -> base unit */
  toBase: (v: number) => number;
  /** base unit -> value in this unit */
  fromBase: (v: number) => number;
}

/** Linear unit: `perBase` = how many of this unit make one base unit. */
export const lin = (key: string, label: string, symbol: string, perBase: number): Unit => ({
  key,
  label,
  symbol,
  toBase: (v) => v / perBase,
  fromBase: (v) => v * perBase,
});

export const CATEGORIES: { key: Category; label: string; defaultUnit: string; presets?: { label: string; value: number; unit: string }[] }[] = [
  { key: "panjang", label: "Panjang", defaultUnit: "m" },
  { key: "luas", label: "Luas", defaultUnit: "m2", presets: [{ label: "Lapangan bola", value: 7140, unit: "m2" }, { label: "1 hektar", value: 1, unit: "ha" }] },
  { key: "volume", label: "Volume", defaultUnit: "l", presets: [{ label: "Galon air", value: 19, unit: "l" }, { label: "Gelas", value: 250, unit: "ml" }] },
  { key: "berat", label: "Berat", defaultUnit: "kg", presets: [{ label: "1 ons", value: 1, unit: "ons" }, { label: "Beras 1 karung", value: 25, unit: "kg" }] },
  {
    key: "suhu",
    label: "Suhu",
    defaultUnit: "c",
    presets: [
      { label: "Air mendidih", value: 100, unit: "c" },
      { label: "Suhu tubuh", value: 37, unit: "c" },
      { label: "Ruangan ber-AC", value: 22, unit: "c" },
      { label: "Air membeku", value: 0, unit: "c" },
    ],
  },
  { key: "kecepatan", label: "Kecepatan", defaultUnit: "kmh", presets: [{ label: "Batas tol", value: 100, unit: "kmh" }, { label: "Jalan kaki", value: 5, unit: "kmh" }] },
];

export const UNITS: Record<Category, Unit[]> = {
  panjang: [
    lin("km", "Kilometer", "km", 0.001),
    lin("m", "Meter", "m", 1),
    lin("cm", "Sentimeter", "cm", 100),
    lin("mm", "Milimeter", "mm", 1000),
    lin("mi", "Mil", "mi", 1 / 1609.344),
    lin("yd", "Yard", "yd", 1 / 0.9144),
    lin("ft", "Kaki (feet)", "ft", 1 / 0.3048),
    lin("in", "Inci", "in", 1 / 0.0254),
    lin("nmi", "Mil laut", "nmi", 1 / 1852),
  ],
  luas: [
    lin("km2", "Kilometer persegi", "km²", 1e-6),
    lin("ha", "Hektar", "ha", 1e-4),
    lin("are", "Are", "a", 0.01),
    lin("m2", "Meter persegi", "m²", 1),
    lin("cm2", "Sentimeter persegi", "cm²", 1e4),
    lin("ac", "Acre", "ac", 1 / 4046.8564224),
    lin("ft2", "Kaki persegi", "ft²", 1 / 0.09290304),
    lin("in2", "Inci persegi", "in²", 1 / 0.00064516),
  ],
  volume: [
    lin("m3", "Meter kubik", "m³", 0.001),
    lin("l", "Liter", "L", 1),
    lin("ml", "Mililiter", "mL", 1000),
    lin("gal", "Galon (US)", "gal", 1 / 3.785411784),
    lin("qt", "Quart (US)", "qt", 1 / 0.946352946),
    lin("pt", "Pint (US)", "pt", 1 / 0.473176473),
    lin("cup", "Cup (US)", "cup", 1 / 0.2365882365),
    lin("floz", "Fluid ounce (US)", "fl oz", 1 / 0.0295735296),
    lin("tbsp", "Sendok makan", "sdm", 1 / 0.0147867648),
    lin("tsp", "Sendok teh", "sdt", 1 / 0.00492892159),
  ],
  berat: [
    lin("ton", "Ton", "t", 0.001),
    lin("kuintal", "Kuintal", "kw", 0.01),
    lin("kg", "Kilogram", "kg", 1),
    lin("ons", "Ons (100 g)", "ons", 10),
    lin("g", "Gram", "g", 1000),
    lin("mg", "Miligram", "mg", 1e6),
    lin("lbs", "Pound", "lb", 1 / 0.45359237),
    lin("oz", "Ounce", "oz", 1 / 0.028349523125),
  ],
  // base = Celsius
  suhu: [
    { key: "c", label: "Celsius", symbol: "°C", toBase: (v) => v, fromBase: (v) => v },
    { key: "f", label: "Fahrenheit", symbol: "°F", toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
    { key: "k", label: "Kelvin", symbol: "K", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    { key: "r", label: "Reamur", symbol: "°R", toBase: (v) => (v * 5) / 4, fromBase: (v) => (v * 4) / 5 },
  ],
  // base = m/s
  kecepatan: [
    lin("kmh", "Kilometer/jam", "km/j", 3.6),
    lin("ms", "Meter/detik", "m/s", 1),
    lin("mph", "Mil/jam", "mph", 1 / 0.44704),
    lin("knot", "Knot", "kn", 1 / 0.514444),
  ],
};

export function format(v: number): string {
  if (!isFinite(v)) return "";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1e12 || a < 1e-6) return v.toExponential(6);
  return String(parseFloat(v.toPrecision(10)));
}
