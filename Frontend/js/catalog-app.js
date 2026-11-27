(() => {
  "use strict";
  const repo = window.CatalogRepository;
  const $ = (selector, root = document) => root.querySelector(selector);
  const grid = $("#product-grid"), search = $("#catalog-search"), clear = $("#catalog-search-clear");
  const modal = $("#product-modal"), modalImage = $("#modal-image"), modalTitle = $("#modal-title");
  const modalMeta = $("#modal-meta"), modalInfo = $("#modal-info"), modalViews = $("#modal-views");
  const modalWhatsapp = $("#modal-whatsapp"), modalHelp = $("#modal-size-help");
  const modalDragSurface = $("#modal-drag-surface"), modalPieceNumber = $("#modal-piece-number");
  const heroProductImage = $("#hero-product-image"), heroProductNextImage = $("#hero-product-next-image");
  const heroProductCurrent = $("#hero-product-current"), heroProductNext = $("#hero-product-next");
  const heroProductCount = $("#hero-product-count"), heroProductMeta = $("#hero-product-meta");
  const heroProductName = $("#hero-product-name"), heroProductType = $("#hero-product-type");
  const heroProductPrice = $("#hero-product-price"), heroProductOpen = $("#hero-product-open");
  const heroProductMedia = $("#hero-product-media");
  const HERO_ROTATION_INTERVAL = 2500, HERO_TRANSITION_DURATION = 600;
  const LOADER_MINIMUM_DURATION = 1050, LOADER_EXIT_DURATION = 760, LOADER_FAILSAFE_DURATION = 4200;
  let state = { collectionId: null, teamId: null, productId: null, query: "" };
  let activeProduct = null, selectedSize = null, activeRole = "frente", lastFocus = null, heroCarousel = null;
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
  function card(entity, image, meta, action, kind, index = 0) {
    const article = create("article", "collection-card is-available reveal");
    article.style.setProperty("--delay", `${Math.min(index, 5) * 60}ms`);
    const trigger = button("", action, "collection-card-shell");
    const media = create("span", "collection-card-media"); const img = create("img"); setImage(img, image, entity.name, "thumbnail"); img.loading = "lazy"; img.decoding = "async"; media.append(img);
    const content = create("span", "collection-card-content");
    const top = create("span", "collection-card-topline"); top.append(create("span", "collection-card-index", String(index + 1).padStart(2, "0")), create("span", "collection-card-status", kind));
    content.append(top, create("span", "collection-card-name", entity.name));
    const footer = create("span", "collection-card-meta"); footer.append(create("span", "", meta), create("strong", "", "Explorar →")); content.append(footer);
    trigger.append(media, content); article.append(trigger); return article;
  }
  function productCard(product, visibleIndex = 0) {
    const article = create("article", "product-card reveal");
    if (product.featured) article.classList.add("is-featured");
    article.style.setProperty("--delay", `${Math.min(visibleIndex % 3, 2) * 70}ms`);
    article.dataset.productId = product.id;
    const media = create("div", "product-media"); media.dataset.side = "frente";
    const img = create("img"); setImage(img, productImage(product), product.name, "thumbnail"); img.loading = "lazy"; img.decoding = "async"; media.append(img);
    if (product.featured) media.append(create("span", "featured-label", "MC Select"));
    const hasBack = Boolean(productImage(product, "back"));
    if (hasBack) {
      const hint = create("span", "hover-hint", "Frente / Reverso"); hint.setAttribute("aria-hidden", "true"); media.append(hint);
      const toggle = button("", () => toggleCardSide(media, product), "image-toggle");
      toggle.setAttribute("aria-label", `Mostrar reverso de ${product.name}`);
      const dots = create("span", "dots"); dots.append(create("i", "active"), create("i"));
      toggle.append(dots, create("span", "side-label", "Frente")); media.append(toggle);
      media.addEventListener("mouseenter", () => setCardSide(media, product, "reverso"));
      media.addEventListener("mouseleave", () => setCardSide(media, product, "frente"));
    } else media.append(create("span", "single-view", "Vista frente"));
    const content = create("div", "product-content"), ctx = repo.context(product);
    const heading = create("div", "product-heading");
    heading.append(create("p", "product-meta", [ctx.team?.name, product.type].filter(Boolean).join(" · ") || "Jersey de fútbol"), create("span", "product-number", String(product.sortOrder).padStart(2, "0")));
    const sizes = create("p", "product-sizes"); sizes.append(create("span", "", "Tallas"), document.createTextNode(product.sizes.join(" · ")));
    const open = button("Ver pieza", () => openProduct(product)); open.append(create("span", "", "↗"));
    content.append(heading, create("h3", "", product.name), create("p", "product-price", money(product.price)), sizes, open);
    article.append(media, content); return article;
  }
  function setCardSide(media, product, side) {
    const image = productImage(product, side === "frente" ? "front" : "back");
    if (!image) return;
    const element = $("img", media), label = $(".side-label", media), dots = [...media.querySelectorAll(".dots i")];
    media.dataset.side = side; setImage(element, image, product.name, side === "frente" ? "thumbnail" : "detail");
    element.alt = `${product.name}, vista ${side}`;
    if (label) label.textContent = side === "frente" ? "Frente" : "Reverso";
    dots.forEach((dot, index) => dot.classList.toggle("active", index === (side === "frente" ? 0 : 1)));
    $(".image-toggle", media)?.setAttribute("aria-label", `Mostrar ${side === "frente" ? "reverso" : "frente"} de ${product.name}`);
  }
  function toggleCardSide(media, product) {
    setCardSide(media, product, media.dataset.side === "frente" ? "reverso" : "frente");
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
    requestAnimationFrame(() => grid.querySelectorAll(".reveal").forEach((item) => item.classList.add("is-visible")));
    const collection = repo.collection(state.collectionId), team = repo.team(state.teamId);

    document.body.classList.toggle(
      "catalog-inner",
      Boolean(collection || state.query)
    );
    if (state.query) {
      const results = repo.search(state.query);
      grid.className = "product-grid"; grid.append(breadcrumb([{ label: "Colecciones", action: () => navigate({ collectionId: null, teamId: null, productId: null }) }, { label: "Resultados" }]), header("Resultados de búsqueda", results.length, () => navigate({ collectionId: null, teamId: null })));
      results.forEach((product, index) => grid.append(productCard(product, index))); if (!results.length) grid.append(empty("No encontramos jerseys"));
      return;
    }
    if (team && collection && team.collectionId === collection.id) {
      const products = repo.products(team.id); grid.className = "product-grid";
      grid.append(breadcrumb([{ label: "Colecciones", action: () => navigate({ collectionId: null, teamId: null }) }, { label: collection.name, action: () => navigate({ collectionId: collection.id, teamId: null }) }, { label: team.name }]), header(team.name, products.length, () => navigate({ teamId: null })));
      products.forEach((product, index) => grid.append(productCard(product, index))); if (!products.length) grid.append(empty("Esta subcolección aún no tiene jerseys"));
      return;
    }
    if (collection) {
      const teams = repo.teams(collection.id); grid.className = "collections-grid";
      grid.append(breadcrumb([{ label: "Colecciones", action: () => navigate({ collectionId: null, teamId: null }) }, { label: collection.name }]), header(collection.name, teams.reduce((sum, item) => sum + repo.products(item.id).length, 0), () => navigate({ collectionId: null, teamId: null })));
      teams.forEach((item, index) => grid.append(card(item, repo.image(item.coverImageId), repo.products(item.id).length + " jerseys", () => navigate({ collectionId: collection.id, teamId: item.id }), "Equipo", index)));
      return;
    }
    state.collectionId = null; state.teamId = null; grid.className = "collections-grid";
    repo.collections().forEach((item, index) => { const teams = repo.teams(item.id); grid.append(card(item, repo.image(item.coverImageId), teams.length + " equipos", () => navigate({ collectionId: item.id, teamId: null }), "Colección", index)); });
  }
  function updateModalImage() {
    const image = productImage(activeProduct, activeRole === "frente" ? "front" : "back");
    setImage(modalImage, image || productImage(activeProduct), activeProduct?.name || "");
    modalImage.alt = `${activeProduct.name}, vista ${activeRole}`;
    [...modalViews.querySelectorAll("button")].forEach((button) => {
      const active = button.dataset.modalSide === activeRole;
      button.classList.toggle("is-active", active); button.setAttribute("aria-pressed", String(active));
    });
  }
  function openProduct(product, updateUrl = true) {
    activeProduct = product; selectedSize = null; activeRole = "frente"; lastFocus = document.activeElement;
    const ctx = repo.context(product); state.collectionId = ctx.collection.id; state.teamId = ctx.team.id; state.productId = product.id;
    if (updateUrl) history.pushState(state, "", paramsFor());
    modalTitle.textContent = product.name; modalMeta.textContent = [ctx.team.name, product.season, product.type].filter(Boolean).join(" · ");
    modalPieceNumber.textContent = `Pieza ${String(product.sortOrder).padStart(2, "0")} / ${String(window.MC_CATALOG.products.length).padStart(2, "0")}`;
    modalInfo.replaceChildren();
    const price = create("div", "modal-price-row"); price.append(create("span", "", "Precio"), create("strong", "", money(product.price))); modalInfo.append(price);
    const row = create("div", "modal-sizes-row"); row.setAttribute("role", "group"); row.append(create("span", "", "Selecciona tu talla")); const list = create("div", "modal-size-list");
    product.sizes.forEach((size) => { const option = button(size, () => selectSize(size), ""); option.dataset.selectSize = size; option.setAttribute("aria-pressed", "false"); list.append(option); }); row.append(list); modalInfo.append(row);
    modalWhatsapp.href = "#contacto"; modalWhatsapp.setAttribute("aria-disabled", "true"); modalWhatsapp.setAttribute("tabindex", "-1"); modalHelp.textContent = "Selecciona una talla para continuar";
    modalHelp.classList.remove("is-selected");
    const hasBack = Boolean(productImage(product, "back")); modalViews.hidden = !hasBack; modalDragSurface.classList.toggle("can-drag", hasBack); $(".modal-drag-hint", modalDragSurface).hidden = !hasBack; updateModalImage();
    modal.hidden = false; document.body.classList.add("modal-open"); heroCarousel?.pause("modal");
    requestAnimationFrame(() => { modal.classList.add("is-open"); $(".modal-close", modal).focus(); });
  }
  function selectSize(size) {
    if (!activeProduct || !activeProduct.sizes.includes(size)) return;
    selectedSize = size;
    modalInfo.querySelectorAll("[data-select-size]").forEach((item) => {
      const selected = item.dataset.selectSize === size; item.setAttribute("aria-pressed", String(selected)); item.classList.remove("is-confirmed");
      if (selected) requestAnimationFrame(() => item.classList.add("is-confirmed"));
    });
    modalHelp.textContent = `Talla seleccionada: ${size}`; modalHelp.classList.add("is-selected"); $(".modal-sizes-row", modalInfo)?.classList.remove("needs-size");
    const message = `Hola, me interesa este jersey de MC Jersey Collection:\n\n${activeProduct.name}\n\nTalla: ${size}\n\n¿Me pueden compartir disponibilidad?`;
    modalWhatsapp.href = `https://wa.me/${activeProduct.whatsappNumber}?text=${encodeURIComponent(message)}`;
    modalWhatsapp.target = "_blank"; modalWhatsapp.rel = "noopener noreferrer"; modalWhatsapp.removeAttribute("aria-disabled"); modalWhatsapp.removeAttribute("tabindex");
  }
  function closeModal(updateUrl = true) {
    if (modal.hidden) return;
    modal.classList.remove("is-open"); document.body.classList.remove("modal-open"); heroCarousel?.resume("modal");
    selectedSize = null; state.productId = null; if (updateUrl) history.pushState(state, "", paramsFor());
    window.setTimeout(() => { modal.hidden = true; activeProduct = null; lastFocus?.focus?.(); }, 220);
  }
  modalWhatsapp.addEventListener("click", (event) => {
    if (activeProduct && !selectedSize) {
      event.preventDefault(); modalHelp.textContent = "Selecciona una talla primero.";
      const row = $(".modal-sizes-row", modalInfo); row?.classList.remove("needs-size"); requestAnimationFrame(() => row?.classList.add("needs-size"));
    }
  });
  modalViews.addEventListener("click", (event) => { const option = event.target.closest("[data-modal-side]"); if (option && activeProduct) { activeRole = option.dataset.modalSide; updateModalImage(); } });
  document.querySelectorAll("[data-close-modal]").forEach((item) => item.addEventListener("click", () => closeModal()));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); trapFocus(event); });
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
  function setupHeroProduct() {
    const products = repo.featured(), hero = $("#hero-product");
    if (!products.length) { hero.hidden = true; return; }
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paused = new Set(document.hidden ? ["hidden"] : []);
    if (document.documentElement.classList.contains("is-loading")) paused.add("loader");
    let index = 0, currentLayer = heroProductCurrent, nextLayer = heroProductNext;
    let currentImage = heroProductImage, nextImage = heroProductNextImage, transitioning = false;
    let timer = 0, metadataTimer = 0, finishTimer = 0;
    const preloads = new Map();
    const source = (product) => {
      const image = productImage(product);
      return image?.detailPath || image?.publicPath || "";
    };
    const renderMetadata = () => {
      const product = products[index], ctx = repo.context(product);
      hero.dataset.productId = product.id; hero.dataset.carouselIndex = String(index + 1);
      heroProductCount.textContent = `${String(index + 1).padStart(2, "0")} / ${String(products.length).padStart(2, "0")}`;
      heroProductName.textContent = ctx.team?.name || product.name;
      heroProductType.textContent = product.type || ""; heroProductType.hidden = !heroProductType.textContent;
      heroProductPrice.textContent = money(product.price); heroProductPrice.hidden = product.price == null;
    };
    const load = (product) => {
      const url = source(product); if (preloads.has(url)) return preloads.get(url);
      const pending = new Promise((resolve) => { const image = new Image(); image.onload = resolve; image.onerror = resolve; image.src = url; if (image.complete) resolve(); });
      preloads.set(url, pending); return pending;
    };
    const schedule = (delay = HERO_ROTATION_INTERVAL) => {
      clearTimeout(timer); if (reducedMotion || paused.size || transitioning) return;
      timer = setTimeout(advance, delay);
    };
    const advance = async () => {
      if (paused.size || transitioning) return;
      const nextIndex = (index + 1) % products.length, nextProduct = products[nextIndex];
      await load(nextProduct); if (paused.size || transitioning) { schedule(); return; }
      transitioning = true; nextImage.src = source(nextProduct); nextImage.alt = `${nextProduct.name}, vista frente`;
      nextLayer.removeAttribute("aria-hidden"); heroProductMeta.classList.add("is-changing");
      requestAnimationFrame(() => requestAnimationFrame(() => heroProductMedia.classList.add("is-transitioning")));
      metadataTimer = setTimeout(() => { index = nextIndex; renderMetadata(); heroProductMeta.classList.remove("is-changing"); }, HERO_TRANSITION_DURATION / 2);
      finishTimer = setTimeout(() => {
        heroProductMedia.classList.remove("is-transitioning");
        currentLayer.classList.remove("is-current"); currentLayer.classList.add("is-next"); currentLayer.setAttribute("aria-hidden", "true");
        nextLayer.classList.remove("is-next"); nextLayer.classList.add("is-current");
        [currentLayer, nextLayer] = [nextLayer, currentLayer]; [currentImage, nextImage] = [nextImage, currentImage];
        transitioning = false; load(products[(index + 1) % products.length]); schedule();
      }, HERO_TRANSITION_DURATION);
    };
    const pause = (reason) => { paused.add(reason); clearTimeout(timer); };
    const resume = (reason) => { paused.delete(reason); schedule(650); };
    currentImage.src = source(products[index]); currentImage.alt = `${products[index].name}, vista frente`; currentImage.fetchPriority = "high";
    renderMetadata(); load(products[(index + 1) % products.length]);
    const preloadRest = () => products.forEach(load);
    if ("requestIdleCallback" in window) requestIdleCallback(preloadRest, { timeout: 2200 }); else setTimeout(preloadRest, 900);
    hero.addEventListener("mouseenter", () => pause("hover")); hero.addEventListener("mouseleave", () => resume("hover"));
    hero.addEventListener("focusin", () => pause("focus")); hero.addEventListener("focusout", (event) => { if (!hero.contains(event.relatedTarget)) resume("focus"); });
    document.addEventListener("visibilitychange", () => document.hidden ? pause("hidden") : resume("hidden"));
    heroProductOpen.addEventListener("click", () => { pause("modal"); openProduct(products[index]); });
    heroCarousel = { pause, resume, destroy: () => { clearTimeout(timer); clearTimeout(metadataTimer); clearTimeout(finishTimer); } };
    schedule();
  }
  function initLoader() {
    const loader = $("#site-loader"), progress = $("#loader-progress"), logo = $("#loader-logo");
    if (!loader || !progress) { document.documentElement.classList.remove("is-loading"); heroCarousel?.resume("loader"); return; }
    const started = performance.now(); let dismissed = false;
    const waitForImage = (image) => new Promise((resolve) => {
      if (!image) return resolve(false); if (image.complete) return resolve(image.naturalWidth > 0);
      image.addEventListener("load", () => resolve(true), { once: true }); image.addEventListener("error", () => resolve(false), { once: true });
    });
    const preload = (src) => new Promise((resolve) => { const image = new Image(); image.onload = () => resolve(true); image.onerror = () => resolve(false); image.src = src; if (image.complete) resolve(image.naturalWidth > 0); });
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const dismiss = () => {
      if (dismissed) return; dismissed = true; clearTimeout(window.__MC_LOADER_FAILSAFE__); progress.style.transform = "scaleX(1)"; loader.classList.add("is-complete");
      setTimeout(() => { document.documentElement.classList.remove("is-loading"); document.documentElement.classList.add("is-loaded"); loader.classList.add("is-hidden"); loader.setAttribute("aria-hidden", "true"); heroCarousel?.resume("loader"); }, LOADER_EXIT_DURATION * .72);
      setTimeout(() => loader.remove(), LOADER_EXIT_DURATION + 80);
    };
    progress.style.transform = "scaleX(.7)";
    const critical = Promise.all([preload("./img/canchamc.png"), waitForImage(heroProductImage), waitForImage(logo)]);
    Promise.race([Promise.all([critical, delay(LOADER_MINIMUM_DURATION)]), delay(LOADER_FAILSAFE_DURATION)]).then(async () => {
      const remaining = Math.max(0, LOADER_MINIMUM_DURATION - (performance.now() - started)); if (remaining) await delay(remaining);
      progress.style.transform = "scaleX(1)"; await delay(190); dismiss();
    }).catch(dismiss);
  }
  function trapFocus(event) {
    if (event.key !== "Tab" || modal.hidden) return;
    const focusable = [...modal.querySelectorAll('button:not([hidden]), a[href]:not([aria-disabled="true"])')];
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  function setupMenu() {
    const header = $(".site-header"), toggle = $(".menu-toggle"), nav = $(".main-nav");
    const close = () => { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Abrir menú"); };
    toggle.addEventListener("click", () => { const open = nav.classList.toggle("is-open"); toggle.setAttribute("aria-expanded", String(open)); toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú"); });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    addEventListener("scroll", () => header.classList.toggle("is-scrolled", scrollY > 24), { passive: true });
  }
  function setupReveals() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { items.forEach((item) => item.classList.add("is-visible")); return; }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); } }), { threshold: .12 });
    items.forEach((item) => observer.observe(item));
  }
  function setupDragInteraction() {
    if (!window.PointerEvent || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gesture = null, frame = 0;
    const paint = (progress, direction) => {
      if (!activeProduct || !productImage(activeProduct, "back")) return;
      const target = activeRole === "frente" ? "reverso" : "frente";
      const shown = progress >= .5 ? target : activeRole;
      setImage(modalImage, productImage(activeProduct, shown === "frente" ? "front" : "back"), activeProduct.name);
      const rotation = progress <= .5 ? direction * progress * 180 : -direction * (180 - progress * 180);
      modalImage.style.transform = `perspective(1100px) rotateY(${rotation}deg) scale(${1 - Math.sin(progress * Math.PI) * .018})`;
      modalImage.style.opacity = String(1 - Math.sin(progress * Math.PI) * .18);
    };
    const finish = (complete) => {
      if (!gesture) return; cancelAnimationFrame(frame);
      if (complete && activeProduct) { activeRole = activeRole === "frente" ? "reverso" : "frente"; updateModalImage(); }
      else if (activeProduct) updateModalImage();
      modalDragSurface.classList.remove("is-dragging"); modalImage.classList.add("is-settling");
      modalImage.style.transform = "perspective(1100px) rotateY(0deg) scale(1)"; modalImage.style.opacity = "1";
      setTimeout(() => { modalImage.classList.remove("is-settling"); modalImage.style.removeProperty("transform"); modalImage.style.removeProperty("opacity"); }, 280);
      gesture = null;
    };
    modalDragSurface.addEventListener("pointerdown", (event) => {
      if (!activeProduct || !productImage(activeProduct, "back") || event.button > 0) return;
      gesture = { id: event.pointerId, startX: event.clientX, startY: event.clientY, progress: 0, horizontal: null };
    });
    modalDragSurface.addEventListener("pointermove", (event) => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const dx = event.clientX - gesture.startX, dy = event.clientY - gesture.startY;
      if (gesture.horizontal === null && Math.hypot(dx, dy) > 7) {
        gesture.horizontal = Math.abs(dx) > Math.abs(dy) * 1.25; if (!gesture.horizontal) { gesture = null; return; }
        modalDragSurface.setPointerCapture?.(event.pointerId); modalDragSurface.classList.add("is-dragging");
      }
      if (!gesture?.horizontal) return; event.preventDefault(); gesture.progress = Math.min(Math.abs(dx) / Math.max(modalDragSurface.clientWidth * .5, 150), 1);
      cancelAnimationFrame(frame); frame = requestAnimationFrame(() => paint(gesture.progress, dx < 0 ? -1 : 1));
    });
    modalDragSurface.addEventListener("pointerup", (event) => { if (gesture && event.pointerId === gesture.id) finish(Boolean(gesture.horizontal && gesture.progress >= .42)); });
    modalDragSurface.addEventListener("pointercancel", () => finish(false));
    modalDragSurface.addEventListener("lostpointercapture", () => { if (gesture) finish(Boolean(gesture.horizontal && gesture.progress >= .42)); });
  }
  function initMobileNavigation() {
    const mobileNav = $("#mobile-nav"); if (!mobileNav) return;
    const items = [...mobileNav.querySelectorAll("[data-mobile-target]")], reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const setActive = (target) => items.forEach((item) => {
      const active = item.dataset.mobileTarget === target; item.classList.toggle("is-active", active);
      if (active && target !== "search") item.setAttribute("aria-current", "page"); else item.removeAttribute("aria-current");
    });
    mobileNav.addEventListener("click", (event) => {
      const item = event.target.closest("[data-mobile-target]"); if (!item) return;
      const target = item.dataset.mobileTarget;
      if (target === "home") { goHome(); setActive("home"); return; }
      const destination = target === "collection" ? $("#coleccion") : search;
      destination?.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: target === "search" ? "center" : "start" });
      setActive(target); if (target === "search") setTimeout(() => search.focus({ preventScroll: true }), reduced.matches ? 0 : 380);
    });
    search.addEventListener("focus", () => { document.body.classList.add("mobile-nav-keyboard-hidden"); setActive("search"); });
    search.addEventListener("blur", () => document.body.classList.remove("mobile-nav-keyboard-hidden"));
    if ("IntersectionObserver" in window) {
      const hero = $(".hero"), catalog = $("#coleccion");
      const spy = new IntersectionObserver(() => {
        if (document.activeElement === search || document.body.classList.contains("catalog-inner")) return;
        const position = catalog.getBoundingClientRect(), current = position.top <= innerHeight * .45 && position.bottom > innerHeight * .25;
        setActive(current ? "collection" : "home");
      }, { rootMargin: "-25% 0px -60%", threshold: [0, .1] });
      spy.observe(hero); spy.observe(catalog);
    }
  }
  $("#product-count").textContent = String(window.MC_CATALOG.products.length); $("#current-year").textContent = String(new Date().getFullYear());
  setupHeroProduct();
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
    link.addEventListener("click", (event) => { event.preventDefault(); goHome(); });
  });
  setupMenu();
  setupReveals();
  setupDragInteraction();
  initMobileNavigation();
  initLoader();
  restoreFromUrl();
})();
