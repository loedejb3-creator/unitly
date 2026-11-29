import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, TEMPERATURE, listUnits, listCategories, canConvert, convert } from "../src/core.js";

test("categories include temperature last", () => {
  assert.deepEqual(listCategories(), ["length", "mass", "duration", "data", "speed", "area", "temperature"]);
});

test("every category has units and every unit has a name and factor", () => {
  for (const [cat, def] of Object.entries(CATEGORIES)) {
    const units = Object.keys(def.units);
    assert.ok(units.length >= 4, cat + " has units");
    for (const [sym, u] of Object.entries(def.units)) {
      assert.equal(typeof u.toBase, "number", sym + " has numeric factor");
      assert.ok(u.toBase > 0, sym + " positive factor");
      assert.ok(u.name.length > 0, sym + " has name");
    }
    assert.ok(def.units[def.base], cat + " declares its base unit");
  }
  for (const [sym, u] of Object.entries(TEMPERATURE)) {
    assert.equal(typeof u.toBase(0), "number", sym + " toBase works");
    assert.equal(typeof u.fromBase(0), "number", sym + " fromBase works");
  }
});

test("listUnits works and rejects unknown categories", () => {
  assert.ok(listUnits("length").includes("km"));
  assert.deepEqual(listUnits("temperature"), ["°C", "°F", "K"]);
  assert.throws(() => listUnits("nope"));
});

test("length conversions are exact", () => {
  assert.equal(convert(1, "length", "km", "m").value, 1000);
  assert.equal(convert(1, "length", "m", "cm").value, 100);
  assert.equal(convert(1, "length", "in", "mm").value, 25.4);
  assert.equal(convert(1, "length", "ft", "m").value, 0.3048);
  assert.equal(convert(1, "length", "mi", "m").value, 1609.344);
  assert.equal(convert(1, "length", "mi", "km").value, 1.609344);
  // round trip
  assert.equal(convert(convert(3, "length", "yd", "m").value, "length", "m", "yd").value, 3);
});

test("mass conversions are exact", () => {
  assert.equal(convert(1, "mass", "kg", "g").value, 1000);
  assert.equal(convert(1, "mass", "lb", "kg").value, 0.45359237);
  assert.ok(Math.abs(convert(2, "mass", "t", "lb").value - 4409.2452437) < 1e-5);
});

test("duration conversions", () => {
  assert.equal(convert(1, "duration", "min", "s").value, 60);
  assert.equal(convert(1, "duration", "h", "min").value, 60);
  assert.equal(convert(1, "duration", "d", "h").value, 24);
  assert.equal(convert(1, "duration", "wk", "d").value, 7);
});

test("data: decimal vs binary families are distinct", () => {
  assert.equal(convert(1, "data", "KB", "B").value, 1000);
  assert.equal(convert(1, "data", "KiB", "B").value, 1024);
  assert.equal(convert(1, "data", "MB", "KB").value, 1000);
  assert.equal(convert(1, "data", "MiB", "KiB").value, 1024);
});

test("speed conversions", () => {
  assert.equal(convert(36, "speed", "km/h", "m/s").value, 10);
  assert.equal(convert(1, "speed", "c", "m/s").value, 299792458);
  assert.ok(Math.abs(convert(100, "speed", "mph", "km/h").value - 160.9344) < 1e-9);
});

test("area conversions", () => {
  assert.equal(convert(1, "area", "km²", "ha").value, 100);
  assert.ok(Math.abs(convert(1, "area", "m²", "ft²").value - 10.763910416709722) < 1e-9);
});

test("temperature conversions", () => {
  assert.equal(convert(0, "temperature", "°C", "°F").value, 32);
  assert.equal(convert(100, "temperature", "°C", "°F").value, 212);
  assert.equal(convert(0, "temperature", "°C", "K").value, 273.15);
  assert.equal(convert(-40, "temperature", "°C", "°F").value, -40);
  assert.equal(convert(32, "temperature", "°F", "°C").value, 0);
  assert.equal(convert(212, "temperature", "°F", "K").value, 373.15);
});

test("below absolute zero is flagged, not hidden", () => {
  const r = convert(-300, "temperature", "°C", "K");
  assert.ok(r.warnings.some((w) => /absolute zero/.test(w)));
  const fine = convert(-100, "temperature", "°C", "K");
  assert.deepEqual(fine.warnings, []);
});

test("cannot mix categories", () => {
  assert.equal(canConvert("length", "km", "kg"), false);
  assert.equal(canConvert("mass", "kg", "°C"), false);
  assert.throws(() => convert(1, "length", "km", "kg"));
  assert.throws(() => convert(1, "nope", "a", "b"));
});

test("bad inputs throw with clear messages", () => {
  assert.throws(() => convert("x", "length", "m", "cm"));
  assert.throws(() => convert(NaN, "length", "m", "cm"));
  assert.throws(() => convert(Infinity, "length", "m", "cm"));
  assert.throws(() => convert(1, "length", "m", "parsecs"));
});

test("result shape and float-noise rounding", () => {
  const r = convert(0.1, "length", "m", "cm");
  assert.deepEqual(Object.keys(r), ["value", "warnings"]);
  assert.equal(r.value, 10);
});
