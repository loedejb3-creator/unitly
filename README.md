# unitly

A unit converter with exact factor tables — a static site plus a tested conversion
core. Zero dependencies, works offline.

## Run the site

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080   # or: npx serve .
```

Pick a category (length, mass, duration, data, speed, area, temperature), enter a
value, choose units. The category table shows every unit's factor to its SI base.

## Run the tests

```bash
npm install
npm test
```

## What's covered

- **Length**: nm → light-years, exact imperial factors (in = 25.4 mm, mi = 1609.344 m)
- **Mass**: mg → tonnes, exact avoirdupois factors (lb = 453.59237 g, st = 6350.29318 g)
- **Duration**: ms → years (365.2425-day average year)
- **Data**: decimal (KB = 1000 B) and binary (KiB = 1024 B) families kept strictly apart
- **Speed**: m/s, km/h, mph, knots, ft/s, c
- **Area**: m², ha, acre, ft², km², cm²
- **Temperature**: affine transforms between °C, °F, K; results below absolute zero
  are computed but flagged with a visible warning, never silently accepted

## Design notes

- All factors live in one exported table (`src/core.js`) shared by the UI and the
  test suite, so the site never shows a factor that isn't tested.
- Conversion is linear-units-through-base / temperature-affine — no hidden rounding:
  output is rounded to 12 significant digits only to strip float noise.
- `convert()` throws clear errors for unknown units, mixed categories and
  non-finite inputs; the UI surfaces those messages verbatim.

## License

MIT
