// unitly core: unit conversion with explicit factor tables.
//
// Linear units go through their SI base factor; temperature uses affine
// transforms. All units are declared in one place so the UI and tests share
// the exact same table — no drift between what's shown and what's tested.

export const CATEGORIES = {
  length: {
    base: "m",
    units: {
      nm: { name: "nanometer", toBase: 1e-9 },
      µm: { name: "micrometer", toBase: 1e-6 },
      mm: { name: "millimeter", toBase: 0.001 },
      cm: { name: "centimeter", toBase: 0.01 },
      m: { name: "meter", toBase: 1 },
      km: { name: "kilometer", toBase: 1000 },
      in: { name: "inch", toBase: 0.0254 },
      ft: { name: "foot", toBase: 0.3048 },
      yd: { name: "yard", toBase: 0.9144 },
      mi: { name: "mile", toBase: 1609.344 },
      nmi: { name: "nautical mile", toBase: 1852 },
      ly: { name: "light-year", toBase: 9460730472580800 },
    },
  },
  mass: {
    base: "g",
    units: {
      mg: { name: "milligram", toBase: 1e-6 },
      g: { name: "gram", toBase: 1 },
      kg: { name: "kilogram", toBase: 1000 },
      t: { name: "metric ton", toBase: 1e6 },
      oz: { name: "ounce", toBase: 28.349523125 },
      lb: { name: "pound", toBase: 453.59237 },
      st: { name: "stone", toBase: 6350.29318 },
    },
  },
  duration: {
    base: "s",
    units: {
      ms: { name: "millisecond", toBase: 0.001 },
      s: { name: "second", toBase: 1 },
      min: { name: "minute", toBase: 60 },
      h: { name: "hour", toBase: 3600 },
      d: { name: "day", toBase: 86400 },
      wk: { name: "week", toBase: 604800 },
      mo: { name: "month (30.44 d avg)", toBase: 2629746 },
      yr: { name: "year (365.2425 d avg)", toBase: 31556952 },
    },
  },
  data: {
    base: "B",
    units: {
      B: { name: "byte", toBase: 1 },
      KB: { name: "kilobyte (1000 B)", toBase: 1e3 },
      MB: { name: "megabyte (1000 KB)", toBase: 1e6 },
      GB: { name: "gigabyte", toBase: 1e9 },
      TB: { name: "terabyte", toBase: 1e12 },
      KiB: { name: "kibibyte (1024 B)", toBase: 1024 },
      MiB: { name: "mebibyte", toBase: 1048576 },
      GiB: { name: "gibibyte", toBase: 1073741824 },
      TiB: { name: "tebibyte", toBase: 1099511627776 },
    },
  },
  speed: {
    base: "m/s",
    units: {
      "m/s": { name: "meter per second", toBase: 1 },
      "km/h": { name: "kilometer per hour", toBase: 1 / 3.6 },
      "mph": { name: "mile per hour", toBase: 0.44704 },
      "kn": { name: "knot", toBase: 1852 / 3600 },
      "ft/s": { name: "foot per second", toBase: 0.3048 },
      "c": { name: "speed of light", toBase: 299792458 },
    },
  },
  area: {
    base: "m²",
    units: {
      "m²": { name: "square meter", toBase: 1 },
      "cm²": { name: "square centimeter", toBase: 0.0001 },
      "km²": { name: "square kilometer", toBase: 1e6 },
      ha: { name: "hectare", toBase: 1e4 },
      "ft²": { name: "square foot", toBase: 0.09290304 },
      ac: { name: "acre", toBase: 4046.8564224 },
    },
  },
};

// Affine temperature units: base = toBase(value), value = fromBase(base).
export const TEMPERATURE = {
  "°C": { name: "Celsius", toBase: (v) => v, fromBase: (v) => v },
  "°F": { name: "Fahrenheit", toBase: (v) => (v - 32) * (5 / 9), fromBase: (v) => v * (9 / 5) + 32 },
  K: { name: "kelvin", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
};

/** All unit symbols in a category (temperature included). */
export function listUnits(category) {
  if (category === "temperature") return Object.keys(TEMPERATURE);
  const cat = CATEGORIES[category];
  if (!cat) throw new Error("unknown category: " + category);
  return Object.keys(cat.units);
}

export function listCategories() {
  return [...Object.keys(CATEGORIES), "temperature"];
}

/** True when both symbols are known and belong to the same category. */
export function canConvert(category, from, to) {
  if (category === "temperature") return TEMPERATURE[from] !== undefined && TEMPERATURE[to] !== undefined;
  const cat = CATEGORIES[category];
  return !!cat && !!cat.units[from] && !!cat.units[to];
}

/**
 * Convert a numeric value between units of one category.
 * Temperature allows physically impossible values (below absolute zero)
 * through the math but flags them with a warning in the result.
 */
export function convert(value, category, from, to) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("value must be a finite number");
  }
  if (!canConvert(category, from, to)) {
    throw new Error(`cannot convert ${from} -> ${to} in category "${category}"`);
  }

  let out, warnings = [];
  if (category === "temperature") {
    const baseC = TEMPERATURE[from].toBase(value);
    out = TEMPERATURE[to].fromBase(baseC);
    if (baseC < -273.15) {
      warnings.push("result is below absolute zero (-273.15 °C) — physically impossible");
    }
  } else {
    const cat = CATEGORIES[category];
    out = (value * cat.units[from].toBase) / cat.units[to].toBase;
  }

  // guard against float noise for values that are exact in the table
  const rounded = Number(out.toPrecision(12));
  return { value: rounded, warnings };
}
