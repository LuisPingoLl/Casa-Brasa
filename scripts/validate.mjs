import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const appJs = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const dataJs = fs.readFileSync(path.join(root, "js", "data.js"), "utf8");
const fontsCss = fs.readFileSync(path.join(root, "css", "fonts.css"), "utf8");
const swJs = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));

const errors = [];

// 1. Verificar ausencia de estilos inline
if (/\sstyle=/.test(html)) errors.push("index.html contiene atributos style= inline.");
if (/\.style\./.test(appJs)) errors.push("js/app.js contiene manipulaciones directas .style.");

// 2. Verificar JSON-LD válido
const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (!ldMatch) {
  errors.push("Falta bloque JSON-LD Schema.org en index.html.");
} else {
  JSON.parse(ldMatch[1]);
}

// 3. Verificar integridad de DATA.menuItems y rutas
const sandbox = { window: {} };
vm.runInNewContext(dataJs, sandbox);
const DATA = sandbox.window.RESTAURANT_DATA;
if (!DATA || !Array.isArray(DATA.menuCategories) || !Array.isArray(DATA.menuItems)) {
  errors.push("RESTAURANT_DATA inválido en js/data.js.");
} else {
  const catIds = new Set(DATA.menuCategories.map((c) => c.id));
  const itemIds = new Set();
  for (const item of DATA.menuItems) {
    if (!catIds.has(item.category)) errors.push(`Categoría inválida en plato ${item.id}: ${item.category}`);
    if (itemIds.has(item.id)) errors.push(`ID duplicado en plato: ${item.id}`);
    itemIds.add(item.id);
    if (!item.description || item.description.trim().length < 5) {
      errors.push(`Descripción faltante en plato: ${item.id}`);
    }
    if (Array.isArray(item.prices)) {
      for (const p of item.prices) {
        if (typeof p.amount !== "number" || p.amount <= 0) {
          errors.push(`Precio inválido en ${item.id} (${p.label})`);
        }
      }
    } else if (!item.priceText) {
      errors.push(`Plato sin precio ni priceText: ${item.id}`);
    }
  }
}

// 4. Verificar que todas las referencias locales existan
const localRefs = new Set();
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const val = m[1];
  if (!val.startsWith("http") && !val.startsWith("#") && !val.startsWith("mailto:") && !val.startsWith("tel:") && !val.startsWith("data:")) {
    localRefs.add(val);
  }
}
for (const m of html.matchAll(/(?:srcset|imagesrcset)="([^"]+)"/g)) {
  for (const part of m[1].split(",")) {
    localRefs.add(part.trim().split(/\s+/)[0]);
  }
}
for (const icon of manifest.icons || []) {
  localRefs.add(icon.src);
}
for (const m of fontsCss.matchAll(/url\(([^)]+)\)/g)) {
  const clean = m[1].replace(/['"]/g, "").replace(/^\.\.\//, "");
  localRefs.add(clean);
}
for (const m of swJs.matchAll(/"\.\/([^"]+)"/g)) {
  localRefs.add(m[1]);
}
for (const item of DATA.menuItems || []) {
  if (item.image) localRefs.add(item.image);
  if (item.imageWebp) localRefs.add(item.imageWebp);
  if (item.imageAvif) localRefs.add(item.imageAvif);
}

for (const ref of localRefs) {
  if (!fs.existsSync(path.join(root, ref))) {
    errors.push(`Archivo faltante: ${ref}`);
  }
}

if (errors.length) {
  console.error("Errores de validación:\n- " + errors.join("\n- "));
  process.exit(1);
}

console.log(`Validación exitosa: ${localRefs.size} rutas verificadas, ${DATA.menuItems.length} ítems de carta íntegros, 0 estilos inline.`);
