(() => {
  "use strict";
  const repo = window.CatalogRepository;
  const $ = (selector, root = document) => root.querySelector(selector);
  const grid = $("#product-grid"), search = $("#catalog-search"), clear = $("#catalog-search-clear");
  const modal = $("#product-modal"), modalImage = $("#modal-image"), modalTitle = $("#modal-title");
  const modalMeta = $("#modal-meta"), modalInfo = $("#modal-info"), modalViews = $("#modal-views");
  const modalWhatsapp = $("#modal-whatsapp"), modalHelp = $("#modal-size-help");
  let state = { collectionId: null, teamId: null, productId: null, query: "" };
  let activeProduct = null, selectedSize = null, activeRole = "front", lastFocus = null;
  const create = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
  const productImage = (product, role = "front") => repo.images(product.id).find((item) => item.role === role) || repo.images(product.id)[0];
  const money = (value) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(value);
  const setImage = (element, image, alt = "", variant = "detail") => {
    if (!image) return;
    element.src = variant === "thumbnail" && image.thumbnailPath ? image.thumbnailPath : (image.detailPath || image.publicPath);
    element.alt = image.alt || alt;
    const width = variant === "thumbnail" ? image.thumbnailWidth : image.optimizedWidth;
    const height = variant === "thumbnail" ? image.thumbnailHeight : image.optimizedHeight;
    if (width || image.width) element.width = width || image.width;
    if (height || image.height) element.height = height || image.height;
  };
  const paramsFor = (next = state) => {
    const params = new URLSearchParams();
    if (next.collectionId) params.set("collection", next.collectionId);
    if (next.teamId) params.set("team", next.teamId);
    if (next.productId) params.set("product", next.productId);
    return params.toString() ? "?" + params : location.pathname;
  };
  function navigate(next, push = true) {
    state = { ...state, ...next, query: "" };
    search.value = ""; clear.hidden = true;
    if (push) history.pushState(state, "", paramsFor());
    render();
   if (document.body.classList.contains("catalog-inner")) {
  window.scrollTo({ top: 0, behavior: "instant" });
} else {
  $("#coleccion").scrollIntoView({ behavior: "instant" });
}
  }
  function button(label, action, className = "product-link") {
    const node = create("button", className, label); node.type = "button"; node.addEventListener("click", action); return node;
  }
  function breadcrumb(items) {
    const nav = create("nav", "catalog-breadcrumbs"); nav.setAttribute("aria-label", "Ruta del catálogo");
    items.forEach((item, index) => {
      if (index) nav.append(create("span", "", "/"));
      if (item.action) nav.append(button(item.label, item.action, "catalog-crumb"));
      else { const current = create("span", "catalog-crumb is-current", item.label); current.setAttribute("aria-current", "page"); nav.append(current); }
    });
    return nav;
  }
  function card(entity, image, meta, action, kind) {
    const article = create("article", "collection-card is-available reveal is-visible");
    const trigger = button("", action, "collection-card-shell");
    const media = create("span", "collection-card-media"); const img = create("img"); setImage(img, image, entity.name, "thumbnail"); img.loading = "lazy"; img.decoding = "async"; media.append(img);
    const content = create("span", "collection-card-content");
    const top = create("span", "collection-card-topline"); top.append(create("span", "collection-card-status", kind));
    content.append(top, create("span", "collection-card-name", entity.name));
    const footer = create("span", "collection-card-meta"); footer.append(create("span", "", meta), create("strong", "", "Explorar →")); content.append(footer);
    trigger.append(media, content); article.append(trigger); return article;
  }
  function productCard(product) {
    const article = create("article", "product-card reveal is-visible"); article.dataset.productId = product.id;
    const media = create("div", "product-media"); const img = create("img"); setImage(img, productImage(product), product.name, "thumbnail"); img.loading = "lazy"; img.decoding = "async"; media.append(img);
    const content = create("div", "product-content"); const ctx = repo.context(product);
    content.append(create("p", "product-meta", [ctx.team?.name, product.type].filter(Boolean).join(" · ")), create("h3", "", product.name), create("p", "product-price", money(product.price)), create("p", "product-sizes", "Tallas · " + product.sizes.join(" · ")), button("Ver pieza ↗", () => openProduct(product)));
    article.append(media, content); return article;
  }
  function header(title, count, backAction) {
    const wrap = create("div", "catalog-header"); const box = create("div");
    if (backAction) box.append(button("← Regresar", backAction, "catalog-back"));
    box.append(create("p", "collection-kicker", "Catálogo"), create("h3", "", title));
    wrap.append(box, create("p", "catalog-header-count", count + (count === 1 ? " pieza" : " piezas"))); return wrap;
  }
  function empty(message) { const node = create("div", "catalog-empty"); node.append(create("h3", "", message), create("p", "", "Prueba otra búsqueda o vuelve al nivel anterior.")); return node; }
  function render() {
    grid.replaceChildren();
    const collection = repo.collection(state.collectionId), team = repo.team(state.teamId);

    document.body.classList.toggle(
      "catalog-inner",
      Boolean(collection || state.query)
    );
    if (state.query) {
      const results = repo.search(state.query);
      grid.className = "product-grid"; grid.append(breadcrumb([{ label: "Colecciones", action: () => navigate({ collectionId: null, teamId: null, productId: null }) }, { label: "Resultados" }]), header("Resultados de búsqueda", results.length, () => navigate({ collectionId: null, teamId: null })));
      results.forEach((product) => grid.append(productCard(product))); if (!results.length) grid.append(empty("No encontramos jerseys"));
      return;
    }
    if (team && collection && team.collectionId === collection.id) {
      const products = repo.products(team.id); grid.className = "product-grid";
      grid.append(breadcrumb([{ label: "Colecciones", action: () => navigate({ collectionId: null, teamId: null }) }, { label: collection.name, action: () => navigate({ collectionId: collection.id, teamId: null }) }, { label: team.name }]), header(team.name, products.length, () => navigate({ teamId: null })));
      products.forEach((product) => grid.append(productCard(product))); if (!products.length) grid.append(empty("Esta subcolección aún no tiene jerseys"));
      return;
    }
    if (collection) {
      const teams = repo.teams(collection.id); grid.className = "collections-grid";
      grid.append(breadcrumb([{ label: "Colecciones", action: () => navigate({ collectionId: null, teamId: null }) }, { label: collection.name }]), header(collection.name, teams.reduce((sum, item) => sum + repo.products(item.id).length, 0), () => navigate({ collectionId: null, teamId: null })));
      teams.forEach((item) => grid.append(card(item, repo.image(item.coverImageId), repo.products(item.id).length + " jerseys", () => navigate({ collectionId: collection.id, teamId: item.id }), "Equipo")));
      return;
    }
    state.collectionId = null; state.teamId = null; grid.className = "collections-grid";
    repo.collections().forEach((item) => { const teams = repo.teams(item.id); grid.append(card(item, repo.image(item.coverImageId), teams.length + " equipos", () => navigate({ collectionId: item.id, teamId: null }), "Colección")); });
  }
  function updateModalImage() {
    const image = productImage(activeProduct, activeRole); setImage(modalImage, image, activeProduct?.name || "");
    [...modalViews.querySelectorAll("button")].forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.modalSide === activeRole)));
  }
  function openProduct(product, updateUrl = true) {
    activeProduct = product; selectedSize = null; activeRole = "front"; lastFocus = document.activeElement;
    const ctx = repo.context(product); state.collectionId = ctx.collection.id; state.teamId = ctx.team.id; state.productId = product.id;
    if (updateUrl) history.pushState(state, "", paramsFor());
    modalTitle.textContent = product.name; modalMeta.textContent = [ctx.team.name, product.season, product.type].filter(Boolean).join(" · ");
    modalInfo.replaceChildren();
    const price = create("div", "modal-price-row"); price.append(create("span", "", "Precio"), create("strong", "", money(product.price))); modalInfo.append(price);
    const row = create("div", "modal-sizes-row"); row.append(create("span", "", "Selecciona tu talla")); const list = create("div", "modal-size-list");
    product.sizes.forEach((size) => { const option = button(size, () => { selectedSize = size; [...list.children].forEach((item) => item.setAttribute("aria-pressed", String(item === option))); modalHelp.textContent = "Talla " + size + " seleccionada"; modalWhatsapp.removeAttribute("aria-disabled"); modalWhatsapp.removeAttribute("tabindex"); }, ""); option.dataset.selectSize = size; option.setAttribute("aria-pressed", "false"); list.append(option); }); row.append(list); modalInfo.append(row);
    modalWhatsapp.href = "#contacto"; modalWhatsapp.setAttribute("aria-disabled", "true"); modalWhatsapp.setAttribute("tabindex", "-1"); modalHelp.textContent = "Selecciona una talla para continuar";
    const hasBack = Boolean(productImage(product, "back")); modalViews.hidden = !hasBack; updateModalImage();
    modal.hidden = false; document.body.classList.add("modal-open"); $(".modal-close", modal).focus();
  }
  function closeModal(updateUrl = true) { if (modal.hidden) return; modal.hidden = true; document.body.classList.remove("modal-open"); activeProduct = null; selectedSize = null; state.productId = null; if (updateUrl) history.pushState(state, "", paramsFor()); lastFocus?.focus?.(); }
  modalWhatsapp.addEventListener("click", (event) => {
    if (!activeProduct || !selectedSize) { event.preventDefault(); modalHelp.textContent = "Selecciona una talla para continuar"; return; }
    const message = `Hola, me interesa este jersey de MC Jersey Collection:\n\n${activeProduct.name}\n\nTalla: ${selectedSize}\n\n¿Me pueden compartir disponibilidad?`;
    modalWhatsapp.href = `https://wa.me/${activeProduct.whatsappNumber}?text=${encodeURIComponent(message)}`;
    modalWhatsapp.target = "_blank"; modalWhatsapp.rel = "noopener noreferrer";
  });
  modalViews.addEventListener("click", (event) => { const option = event.target.closest("[data-modal-side]"); if (option) { activeRole = option.dataset.modalSide; updateModalImage(); } });
  document.querySelectorAll("[data-close-modal]").forEach((item) => item.addEventListener("click", () => closeModal()));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
  search.addEventListener("input", () => { state.query = search.value; clear.hidden = !state.query; render(); });
  clear.addEventListener("click", () => { state.query = ""; search.value = ""; clear.hidden = true; render(); search.focus(); });
  function restoreFromUrl(open = true) {
    const params = new URLSearchParams(location.search); const product = repo.product(params.get("product"));
    const team = repo.team(params.get("team") || product?.teamCollectionId); const collection = repo.collection(params.get("collection") || team?.collectionId);
    state = { collectionId: collection?.id || null, teamId: team && collection && team.collectionId === collection.id ? team.id : null, productId: product?.id || null, query: "" };
    render(); if (open && product && product.teamCollectionId === state.teamId) openProduct(product, false); else closeModal(false);
  }
  window.addEventListener("popstate", () => restoreFromUrl());
  document.querySelectorAll("[data-whatsapp-general]").forEach((link) => { link.href = "https://wa.me/523310240877?text=" + encodeURIComponent("Hola, quiero información sobre los jerseys disponibles en MC Jersey Collection.\n\n¿Me pueden compartir disponibilidad y modelos?"); link.target = "_blank"; link.rel = "noopener noreferrer"; });
  document.querySelectorAll("[data-order-phone]").forEach((link) => { link.href = "https://wa.me/" + link.dataset.orderPhone + "?text=" + encodeURIComponent("Hola, quiero hacer un pedido en MC Jersey Collection. ¿Me pueden compartir disponibilidad?"); link.target = "_blank"; link.rel = "noopener noreferrer"; });
  $("#product-count").textContent = String(window.MC_CATALOG.products.length); $("#current-year").textContent = String(new Date().getFullYear());
  const heroProducts = repo.featured(); if (heroProducts.length) { let index = 0; const show = () => { const product = heroProducts[index]; const heroImage = productImage(product); setImage($("#hero-product-image"), heroImage, product.name); $("#hero-product-image").fetchPriority = "high"; $("#hero-product-name").textContent = product.name; $("#hero-product-type").textContent = product.type; $("#hero-product-price").textContent = money(product.price); $("#hero-product-count").textContent = String(index + 1).padStart(2, "0") + " / " + String(heroProducts.length).padStart(2, "0"); $("#hero-product-open").onclick = () => openProduct(product); index = (index + 1) % heroProducts.length; }; show(); setInterval(show, 3500); }
  function goHome() {
  state = {
    collectionId: null,
    teamId: null,
    productId: null,
    query: ""
  };

  search.value = "";
  clear.hidden = true;

  history.pushState(state, "", location.pathname);
  render();

  window.scrollTo({ top: 0, behavior: "instant" });
}

document.querySelectorAll('a[href="#inicio"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    goHome();
  });
});
  const menu = $(".menu-toggle"), nav = $("#main-nav"); menu?.addEventListener("click", () => { const open = menu.getAttribute("aria-expanded") !== "true"; menu.setAttribute("aria-expanded", String(open)); nav.classList.toggle("open", open); });
  $("#mobile-nav")?.addEventListener("click", (event) => {
    const item = event.target.closest("[data-mobile-target]");
    if (!item) return;
    const target = item.dataset.mobileTarget;
   if (target === "home") goHome();
    if (target === "collection") $("#coleccion")?.scrollIntoView({ behavior: "smooth" });
    if (target === "search") {
      $("#coleccion")?.scrollIntoView({ behavior: "smooth" });
      search.focus({ preventScroll: true });
    }
    $("#mobile-nav").querySelectorAll("[data-mobile-target]").forEach((node) => {
      node.classList.toggle("is-active", node === item);
      if (node === item) node.setAttribute("aria-current", "page"); else node.removeAttribute("aria-current");
    });
  });
  document.documentElement.classList.remove("is-loading"); document.documentElement.classList.add("is-loaded");
  restoreFromUrl();
})();
