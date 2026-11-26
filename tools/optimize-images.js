const fs = require("fs");
const path = require("path");
const vm = require("vm");
const sharp = require("sharp");

const workspace = path.resolve(__dirname, "..");
const frontend = path.join(workspace, "Frontend");
const catalogFile = path.join(frontend, "js", "catalog-data.js");
const outputRoot = path.join(frontend, "img", "catalog-optimized");
const thumbDir = path.join(outputRoot, "thumbnails");
const detailDir = path.join(outputRoot, "detail");
const THUMB_WIDTH = 560;
const DETAIL_WIDTH = 1120;
const THUMB_QUALITY = 82;
const DETAIL_QUALITY = 88;

function readCatalog() {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(catalogFile, "utf8"), sandbox, { filename: catalogFile });
  return JSON.parse(JSON.stringify(sandbox.window.MC_CATALOG));
}
const publicPath = (kind, filename) => `./img/catalog-optimized/${kind}/${filename}`;
const sourcePath = (value) => path.join(frontend, decodeURI(value.replace(/^\.\//, "")).split("/").join(path.sep));

async function convert(source, target, width, quality) {
  await sharp(source, { failOn: "error" })
    .rotate()
    .resize({ width, fit: "inside", withoutEnlargement: true })
    .webp({ quality, alphaQuality: 100, smartSubsample: true, effort: 5 })
    .toFile(target);
  const meta = await sharp(target).metadata();
  const stat = fs.statSync(target);
  return { width: meta.width, height: meta.height, bytes: stat.size, format: meta.format };
}

async function main() {
  const catalog = readCatalog();
  fs.mkdirSync(thumbDir, { recursive: true });
  fs.mkdirSync(detailDir, { recursive: true });
  let originalBytes = 0, thumbnailBytes = 0, detailBytes = 0, thumbnails = 0;
  for (const image of catalog.images) {
    const source = sourcePath(image.originalPath);
    if (!fs.existsSync(source)) throw new Error("Original inexistente: " + source);
    originalBytes += fs.statSync(source).size;
    const detailName = `${image.id}-${image.role}.webp`;
    const detailMeta = await convert(source, path.join(detailDir, detailName), DETAIL_WIDTH, DETAIL_QUALITY);
    image.detailPath = publicPath("detail", detailName);
    image.optimizedWidth = detailMeta.width;
    image.optimizedHeight = detailMeta.height;
    image.optimizedBytes = detailMeta.bytes;
    detailBytes += detailMeta.bytes;
    if (image.role === "front") {
      const thumbName = `${image.id}-thumb.webp`;
      const thumbMeta = await convert(source, path.join(thumbDir, thumbName), THUMB_WIDTH, THUMB_QUALITY);
      image.thumbnailPath = publicPath("thumbnails", thumbName);
      image.thumbnailWidth = thumbMeta.width;
      image.thumbnailHeight = thumbMeta.height;
      image.thumbnailBytes = thumbMeta.bytes;
      thumbnailBytes += thumbMeta.bytes;
      thumbnails += 1;
    } else {
      image.thumbnailPath = null;
    }
    image.publicPath = image.detailPath;
  }
  catalog.optimization = {
    generatedAt: new Date().toISOString(), thumbnailWidth: THUMB_WIDTH, detailWidth: DETAIL_WIDTH,
    thumbnailQuality: THUMB_QUALITY, detailQuality: DETAIL_QUALITY, originalBytes,
    thumbnailBytes, detailBytes, optimizedBytes: thumbnailBytes + detailBytes,
    thumbnails, details: catalog.images.length
  };
  const temporary = catalogFile + ".tmp";
  fs.writeFileSync(temporary, "window.MC_CATALOG = Object.freeze(" + JSON.stringify(catalog, null, 2) + ");\n", "utf8");
  fs.renameSync(temporary, catalogFile);
  console.log(JSON.stringify(catalog.optimization, null, 2));
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
