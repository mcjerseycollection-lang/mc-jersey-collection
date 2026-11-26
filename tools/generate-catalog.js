const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const workspace = path.resolve(__dirname, "..");
const root = path.join(workspace, "Frontend", "img", "Página web img jerseys");
const output = path.join(workspace, "Frontend", "js", "catalog-data.js");
if (fs.existsSync(output) && !process.argv.includes("--initial-catalog")) {
  throw new Error("catalog-data.js ya existe. Se canceló la importación para proteger UUID, precios y contactos. Use optimize-images.js para actualizar derivados.");
}
const sizes = ["CH", "M", "GDE", "XL"];
const phones = ["523310240877", "523332509251"];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
const slug = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const normalize = (value) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/\.(png|jpe?g)$/i, "").replace(/\b(rerverso|reverso|reversa|espalda)\b/gi, "")
  .replace(/\bS-(?:XXL|\d+XL)\b/gi, "").replace(/\s+/g, " ").trim();
const dimensions = (buffer, ext) => ext === "png"
  ? [buffer.readUInt32BE(16), buffer.readUInt32BE(20)]
  : [null, null];
const all = walk(root).filter((file) => !file.includes(path.sep + "MC Jersey" + path.sep));
const records = all.map((file) => {
  const buffer = fs.readFileSync(file);
  const relative = path.relative(root, file).split(path.sep);
  const filename = relative.pop();
  const ext = path.extname(file).slice(1).toLowerCase();
  const [width, height] = dimensions(buffer, ext);
  return { file, relative, filename, ext, width, height, bytes: buffer.length };
});

const collectionDefs = [
  ["La Liga 26-27", "la-liga-26-27"],
  ["Liga Mx 26-27", "liga-mx-26-27"],
  ["Retro Liga MX", "retro-liga-mx"]
];
const collections = collectionDefs.map(([name, key], index) => ({
  id: crypto.randomUUID(), key, name, slug: key, status: "published", sortOrder: index + 1, coverImageId: null
}));
const collectionByName = new Map(collections.map((item) => [item.name, item]));
const teamMap = new Map();
for (const record of records) {
  const collectionName = record.relative[0];
  const collection = collectionByName.get(collectionName);
  if (!collection) continue;
  let teamName = collectionName === "La Liga 26-27" ? record.relative[2] : record.relative[1];
  if (collectionName === "Liga Mx 26-27" && record.relative.at(-1) === "Necaxa") teamName = "Necaxa";
  const key = collection.key + ":" + slug(teamName);
  if (!teamMap.has(key)) teamMap.set(key, {
    id: crypto.randomUUID(), key, collectionId: collection.id, name: teamName, slug: slug(teamName),
    status: "published", sortOrder: teamMap.size + 1, coverImageId: null
  });
  record.collection = collection;
  record.team = teamMap.get(key);
}
const teams = [...teamMap.values()];

const specialBack = new Map([
  ["Málaga Visita 26-27.png", "Málaga 26-27 Reverso.png"],
  ["Monterrey Visitante 26-27.png", "Monterrey  Visitante 26-27 Reversa.png"],
  ["Chivas 3era Equipacion S-4XL.png", "Chivas 3ra equipacion Espalda.png"],
  ["Chivas Retro 110th S-XXL.png", "Chivas  Retro 110th Reverso.png"],
  ["Chivas edicion especial dorada S-4XL.png", "Chivas edicion especial Reverso.png"]
  ,["Toluca 26-27 Local.png", "Toluca Local 26-27 Reverso.png"]
  ,["Chivas Retro 110th Roja Manga Larga.png", "Chivas Retro 110th Retro Roja Manga larga Reverso.png"]
]);
const isBack = (name) => /reverso|rerverso|reversa|espalda/i.test(name);
const products = [];
const images = [];
const used = new Set();
for (const front of records.filter((item) => !isBack(item.filename))) {
  let back = records.find((item) => item.team === front.team && item.filename === specialBack.get(front.filename));
  if (!back) back = records.find((item) => item.team === front.team && isBack(item.filename) && normalize(item.filename) === normalize(front.filename));
  if (!back || used.has(back.file)) throw new Error("No se pudo asociar reverso: " + front.file);
  used.add(back.file);
  const clean = front.filename.replace(/\.(png|jpe?g)$/i, "").replace(/\s+S-(?:XXL|\d+XL)$/i, "");
  const name = "Jersey " + clean.replace(/^Chivas 26-27 (120th|Entrenamiento)$/i, "Chivas $1 26-27");
  const season = clean.match(/\b\d{2}-\d{2}\b/)?.[0] || "";
  const type = clean.match(/\b(Local|Visita|Visitante|Portero|Entrenamiento|Retro|120th)\b/i)?.[0] || "";
  const product = {
    id: crypto.randomUUID(), teamCollectionId: front.team.id, name, slug: slug(clean), season, type,
    price: front.collection.key === "retro-liga-mx" || /\bretro\b/i.test(clean) ? 850 : 750,
    currency: "MXN", sizes, status: "published", availabilityStatus: "contact",
    whatsappNumber: phones[products.length % 2], featured: false, sortOrder: products.length + 1
  };
  const makeImage = (source, role, order) => ({
    id: crypto.randomUUID(), productId: product.id, role,
    originalPath: "./img/Página web img jerseys/" + path.relative(root, source.file).split(path.sep).join("/"),
    publicPath: "./img/Página web img jerseys/" + path.relative(root, source.file).split(path.sep).map(encodeURIComponent).join("/"),
    originalFilename: source.filename, format: source.ext, width: source.width, height: source.height,
    bytes: source.bytes, alt: name + (role === "front" ? ", vista frontal" : ", vista posterior"),
    sortOrder: order, status: "published"
  });
  const frontImage = makeImage(front, "front", 1);
  const backImage = makeImage(back, "back", 2);
  images.push(frontImage, backImage);
  product.featured = ["Barcelona Local 26-27.png", "Chivas 26-27 120th.png", "Chivas Retro 110th S-XXL.png"].includes(front.filename);
  products.push(product);
  if (!front.team.coverImageId) front.team.coverImageId = frontImage.id;
  if (!front.collection.coverImageId) front.collection.coverImageId = frontImage.id;
}
if (collections.length !== 3 || teams.length !== 36 || products.length !== 75 || images.length !== 150) {
  throw new Error(`Inventario inesperado: ${collections.length}/${teams.length}/${products.length}/${images.length}`);
}
const catalog = { schemaVersion: 2, collections, teams, products, images, allowedSizes: sizes, contactNumbers: phones };
fs.writeFileSync(output, "window.MC_CATALOG = Object.freeze(" + JSON.stringify(catalog, null, 2) + ");\n", "utf8");
console.log(`Generado ${path.relative(workspace, output)}: 3 colecciones, 36 equipos, 75 productos, 150 imágenes.`);
