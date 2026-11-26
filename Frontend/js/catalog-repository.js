(() => {
  "use strict";
  const data = window.MC_CATALOG;
  const allowedImagePrefix = "./img/";
  const assert = (condition, message) => { if (!condition) throw new Error("Catálogo inválido: " + message); };
  assert(data && data.schemaVersion === 2, "versión de esquema");
  const entities = ["collections", "teams", "products", "images"];
  entities.forEach((key) => assert(Array.isArray(data[key]), key));
  const ids = new Set();
  entities.flatMap((key) => data[key]).forEach((item) => {
    assert(item && typeof item.id === "string" && !ids.has(item.id), "identificador duplicado");
    ids.add(item.id);
  });
  const collectionIds = new Set(data.collections.map((item) => item.id));
  const teamIds = new Set(data.teams.map((item) => item.id));
  const productIds = new Set(data.products.map((item) => item.id));
  data.teams.forEach((item) => assert(collectionIds.has(item.collectionId), "equipo huérfano"));
  data.products.forEach((item) => {
    assert(teamIds.has(item.teamCollectionId), "producto huérfano");
    assert(Number.isFinite(item.price) && item.price >= 0, "precio");
    assert(Array.isArray(item.sizes) && item.sizes.every((size) => data.allowedSizes.includes(size)), "tallas");
    assert(data.contactNumbers.includes(item.whatsappNumber), "contacto");
  });
  data.images.forEach((item) => {
    assert(productIds.has(item.productId), "imagen huérfana");
    assert(typeof item.publicPath === "string" && item.publicPath.startsWith(allowedImagePrefix) && !/^javascript:/i.test(item.publicPath), "ruta de imagen");
    if (item.detailPath) assert(item.detailPath.startsWith("./img/catalog-optimized/detail/"), "ruta de detalle");
    if (item.thumbnailPath) assert(item.thumbnailPath.startsWith("./img/catalog-optimized/thumbnails/"), "ruta de miniatura");
  });
  const published = (items) => items.filter((item) => item.status === "published").sort((a, b) => a.sortOrder - b.sortOrder);
  const normalize = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const image = (id) => data.images.find((item) => item.id === id && item.status === "published") || null;
  window.CatalogRepository = Object.freeze({
    collections: () => published(data.collections),
    collection: (id) => data.collections.find((item) => item.id === id && item.status === "published") || null,
    teams: (collectionId) => published(data.teams.filter((item) => item.collectionId === collectionId)),
    team: (id) => data.teams.find((item) => item.id === id && item.status === "published") || null,
    products: (teamId) => published(data.products.filter((item) => item.teamCollectionId === teamId)),
    product: (id) => data.products.find((item) => item.id === id && item.status === "published") || null,
    images: (productId) => published(data.images.filter((item) => item.productId === productId)),
    image,
    featured: () => published(data.products.filter((item) => item.featured)),
    search: (term) => {
      const query = normalize(term);
      if (!query) return [];
      return published(data.products).filter((product) => {
        const team = data.teams.find((item) => item.id === product.teamCollectionId);
        const collection = data.collections.find((item) => item.id === team?.collectionId);
        return normalize([product.name, product.season, product.type, team?.name, collection?.name].join(" ")).includes(query);
      });
    },
    context: (product) => {
      const team = product ? data.teams.find((item) => item.id === product.teamCollectionId) : null;
      return { team, collection: team ? data.collections.find((item) => item.id === team.collectionId) : null };
    }
  });
})();
