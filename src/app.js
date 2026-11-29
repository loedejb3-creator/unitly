import { CATEGORIES, TEMPERATURE, listCategories, listUnits, convert } from "./core.js";

const $value = document.getElementById("value");
const $category = document.getElementById("category");
const $from = document.getElementById("from");
const $to = document.getElementById("to");
const $result = document.getElementById("result");
const $warning = document.getElementById("warning");
const $detail = document.getElementById("detail");
const $table = document.getElementById("unitTable");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function unitName(cat, sym) {
  if (cat === "temperature") return TEMPERATURE[sym].name;
  return CATEGORIES[cat].units[sym].name;
}

function fmt(n) {
  if (!Number.isFinite(n)) return "—";
  if (n !== 0 && (Math.abs(n) >= 1e12 || Math.abs(n) < 1e-6)) return n.toExponential(6);
  return Number(n.toPrecision(10)).toLocaleString("en-US", { maximumFractionDigits: 10 });
}

function fillUnits() {
  const cat = $category.value;
  const units = listUnits(cat);
  for (const sel of [$from, $to]) {
    sel.innerHTML = "";
    for (const u of units) {
      const opt = document.createElement("option");
      opt.value = u;
      opt.textContent = u + " — " + unitName(cat, u);
      sel.appendChild(opt);
    }
  }
  $to.selectedIndex = Math.min(1, units.length - 1);

  // unit table for the category
  const rows = units.map((u) => {
    const base = cat === "temperature" ? null : CATEGORIES[cat].units[u].toBase;
    const factor = base === null ? "affine (°C scale)" : fmt(base) + " " + CATEGORIES[cat].base;
    return "<tr><td>" + esc(u) + "</td><td>" + esc(unitName(cat, u)) + "</td><td>" + esc(factor) + "</td></tr>";
  });
  $table.innerHTML = "<thead><tr><th>Symbol</th><th>Name</th><th>Factor to base (" +
    esc(cat === "temperature" ? "°C" : CATEGORIES[cat].base) + ")</th></tr></thead><tbody>" + rows.join("") + "</tbody>";
}

function update() {
  fillSelectsIfCategoryChanged();
  const cat = $category.value;
  const v = Number($value.value);
  const from = $from.value;
  const to = $to.value;

  if (!Number.isFinite(v)) {
    $result.textContent = "—";
    $warning.classList.add("hidden");
    $detail.textContent = "Enter a finite number.";
    return;
  }

  try {
    const r = convert(v, cat, from, to);
    $result.innerHTML = esc(fmt(v) + " " + from) + " &nbsp;=&nbsp; <strong>" + esc(fmt(r.value) + " " + to) + "</strong>";
    if (r.warnings.length) {
      $warning.textContent = "⚠ " + r.warnings.join(" · ");
      $warning.classList.remove("hidden");
    } else {
      $warning.classList.add("hidden");
    }
    $detail.textContent =
      unitName(cat, from) + " → " + unitName(cat, to) +
      (cat === "temperature" ? " · affine transform via Celsius" :
        " · via base " + CATEGORIES[cat].base);
  } catch (e) {
    $result.textContent = e.message;
    $detail.textContent = "";
  }
}

let lastCategory = "";
function fillSelectsIfCategoryChanged() {
  if ($category.value !== lastCategory) {
    lastCategory = $category.value;
    fillUnits();
  }
}

for (const c of listCategories()) {
  const opt = document.createElement("option");
  opt.value = c;
  opt.textContent = c;
  $category.appendChild(opt);
}

$category.addEventListener("change", () => { fillUnits(); update(); });
$from.addEventListener("change", update);
$to.addEventListener("change", update);
$value.addEventListener("input", update);
document.getElementById("swap").addEventListener("click", () => {
  const a = $from.selectedIndex;
  $from.selectedIndex = $to.selectedIndex;
  $to.selectedIndex = a;
  update();
});

$category.value = "length";
lastCategory = "";
fillSelectsIfCategoryChanged();
update();
