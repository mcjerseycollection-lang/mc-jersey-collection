(() => {
  "use strict";

  const STORE_CONFIG = {
    whatsappNumber: "523310240877",
    orderPhones: ["523310240877", "523332509251"]
  };

  const products = Array.isArray(window.MC_PRODUCTS) ? window.MC_PRODUCTS : [];
  const collections = Array.isArray(window.MC_COLLECTIONS) ? window.MC_COLLECTIONS : [];
  const grid = document.querySelector("#product-grid");
  const catalogView = document.querySelector("#catalog-view");
  const catalogSearch = document.querySelector("#catalog-search");
  const catalogSearchClear = document.querySelector("#catalog-search-clear");
  const modal = document.querySelector("#product-modal");
  const modalImage = document.querySelector("#modal-image");
  const modalTitle = document.querySelector("#modal-title");
  const modalMeta = document.querySelector("#modal-meta");
  const modalInfo = document.querySelector("#modal-info");
  const modalViews = document.querySelector("#modal-views");
  const modalViewButtons = [...modalViews.querySelectorAll("[data-modal-side]")];
  const modalPieceNumber = document.querySelector("#modal-piece-number");
  const modalWhatsapp = document.querySelector("#modal-whatsapp");
  const modalDragSurface = document.querySelector("#modal-drag-surface");
  const modalSizeHelp = document.querySelector("#modal-size-help");
  const HERO_ROTATION_INTERVAL = 2500;
  const HERO_TRANSITION_DURATION = 600;
  const heroProductImage = document.querySelector("#hero-product-image");
  const heroProductNextImage = document.querySelector("#hero-product-next-image");
  const heroProductCurrent = document.querySelector("#hero-product-current");
  const heroProductNext = document.querySelector("#hero-product-next");
  const heroProductCount = document.querySelector("#hero-product-count");
  const heroProductMeta = document.querySelector("#hero-product-meta");
  const heroProductName = document.querySelector("#hero-product-name");
  const heroProductType = document.querySelector("#hero-product-type");
  const heroProductPrice = document.querySelector("#hero-product-price");
  const heroProductOpen = document.querySelector("#hero-product-open");
  const heroProductMedia = document.querySelector("#hero-product-media");
  let activeProduct = null;
  let modalSide = "frente";
  let heroCarousel = null;
  let lastFocusedElement = null;
  let selectedSize = null;
  const catalogState = {
    viewMode: "collections",
    currentCollection: null,
    searchTerm: ""
  };

  const LOADER_MINIMUM_DURATION = 1050;
  const LOADER_EXIT_DURATION = 760;
  const LOADER_FAILSAFE_DURATION = 4200;

  const primaryImage = (product) => product.imagenFrente || product.imagenReverso;
  const hasTwoViews = (product) => Boolean(product.imagenFrente && product.imagenReverso);
  const formatPrice = (price) => price == null ? "" : `$${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(price)} MXN`;

  function whatsappMessage(product, size = null) {
    if (!product) return "Hola, quiero información sobre los jerseys disponibles en MC Jersey Collection.\n\n¿Me pueden compartir disponibilidad y modelos?";
    return `Hola, me interesa este jersey de MC Jersey Collection:\n\n${product.nombre}\n\nTalla: ${size}\n\n¿Me pueden compartir disponibilidad?`;
  }

  function buildWhatsappUrl(product, size = null) {
    if (product && !size) return "";
    const productIndex = product ? products.indexOf(product) : -1;
    const assignedNumber = productIndex >= 0
      ? STORE_CONFIG.orderPhones[productIndex % 2]
      : STORE_CONFIG.whatsappNumber;
    const number = assignedNumber.replace(/\D/g, "");
    if (!number) return "";
    return `https://wa.me/${number}?text=${encodeURIComponent(whatsappMessage(product, size))}`;
  }

  function configureWhatsappLink(link, product = null, size = null) {
    const url = buildWhatsappUrl(product, size);
    if (url) {
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.removeAttribute("aria-disabled");
      link.removeAttribute("tabindex");
    } else {
      link.href = "#contacto";
      link.removeAttribute("target");
      link.setAttribute("aria-disabled", "true");
      if (product) link.setAttribute("tabindex", "-1");
    }
  }

  function configureOrderLinks() {
    const message = "Hola, quiero hacer un pedido en MC Jersey Collection. ¿Me pueden compartir disponibilidad?";
    document.querySelectorAll("[data-order-phone]").forEach((link) => {
      const number = link.dataset.orderPhone;
      if (!STORE_CONFIG.orderPhones.includes(number)) return;
      link.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    });
  }

  function handleUnconfiguredWhatsapp(event) {
    if (STORE_CONFIG.whatsappNumber) return;
    event.preventDefault();
    if (event.currentTarget === modalWhatsapp) {
      const help = modal.querySelector(".modal-help");
      help.textContent = "El número de WhatsApp estará disponible próximamente.";
      help.setAttribute("role", "status");
      return;
    }
    const note = document.querySelector("#whatsapp-note");
    note.hidden = false;
    note.focus?.();
    document.querySelector("#contacto").scrollIntoView({ behavior: "smooth" });
  }

  function productCard(product, visibleIndex) {
    const index = products.indexOf(product);
    const image = primaryImage(product);
    const initialSide = product.imagenFrente ? "frente" : "reverso";
    const meta = [product.equipo, product.tipo].filter(Boolean).join(" · ");
    const article = document.createElement("article");
    article.className = "product-card reveal";
    if (product.destacado) article.classList.add("is-featured");
    article.style.setProperty("--delay", `${Math.min(visibleIndex % 3, 2) * 70}ms`);
    article.dataset.productId = product.id;
    article.innerHTML = `
      <div class="product-media" data-side="${initialSide}">
        <img src="${image}" alt="${product.nombre}, vista ${initialSide}" width="1122" height="1402" loading="lazy" decoding="async">
        ${product.destacado ? `<span class="featured-label">MC Select</span>` : ""}
        ${hasTwoViews(product) ? `<span class="hover-hint" aria-hidden="true">Frente / Reverso</span><button class="image-toggle" type="button" aria-label="Mostrar reverso de ${product.nombre}"><span class="dots"><i class="active"></i><i></i></span><span class="side-label">Frente</span></button>` : `<span class="single-view">Vista ${initialSide}</span>`}
      </div>
      <div class="product-content">
        <div class="product-heading"><p class="product-meta">${meta || "Jersey de fútbol"}</p><span class="product-number">${String(index + 1).padStart(2, "0")}</span></div>
        <h3>${product.nombre}</h3>
        ${product.precio != null ? `<p class="product-price">${formatPrice(product.precio)}</p>` : ""}
        ${product.tallas.length ? `<p class="product-sizes"><span>Tallas</span>${product.tallas.join(" · ")}</p>` : ""}
        <button class="product-link" type="button" data-open-product="${product.id}">Ver pieza <span aria-hidden="true">↗</span></button>
      </div>`;

    if (hasTwoViews(product)) {
      const front = new Image(); front.src = product.imagenFrente;
      const back = new Image(); back.src = product.imagenReverso;
      const media = article.querySelector(".product-media");
      const toggle = article.querySelector(".image-toggle");
      toggle.addEventListener("click", () => toggleCardSide(media, product));
      media.addEventListener("mouseenter", () => setCardSide(media, product, "reverso"));
      media.addEventListener("mouseleave", () => setCardSide(media, product, "frente"));
    }
    return article;
  }

  const normalizeSearch = (value) => value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

  function collectionProducts(collectionId) {
    return products.filter((product) => product.collection === collectionId);
  }

  function matchesSearch(product, term) {
    const collection = collections.find((item) => item.id === product.collection);
    const searchable = [
      product.nombre,
      product.equipo,
      product.categoria,
      product.tipo,
      product.temporada,
      product.collection,
      collection?.name
    ].filter(Boolean).join(" ");
    return normalizeSearch(searchable).includes(term);
  }

  function collectionCover(collection, index) {
    const relatedProducts = collectionProducts(collection.id);
    const isAvailable = collection.status === "available" && relatedProducts.length > 0;
    const number = String(index + 1).padStart(2, "0");
    const article = document.createElement("article");
    article.className = `collection-card reveal ${isAvailable ? "is-available" : "is-coming-soon"}`;
    article.style.setProperty("--delay", `${Math.min(index, 5) * 60}ms`);
    article.style.setProperty("--collection-index", `"${number}"`);

    const content = `
      ${isAvailable ? `<span class="collection-card-media" aria-hidden="true"><img src="${collection.image || primaryImage(relatedProducts[0])}" alt="" width="1122" height="1402" loading="lazy" decoding="async"></span>` : `<span class="collection-card-geometry" aria-hidden="true"><i></i><i></i></span>`}
      <span class="collection-card-content">
        <span class="collection-card-topline"><span class="collection-card-index">${number}</span><span class="collection-card-status">${isAvailable ? "Disponible" : "Próximamente"}</span>${isAvailable ? "" : `<span class="collection-card-lock" aria-hidden="true"><i></i></span>`}</span>
        <span class="collection-card-name">${collection.name}</span>
        ${isAvailable ? `<span class="collection-card-meta"><span>${relatedProducts.length} ${relatedProducts.length === 1 ? "pieza" : "piezas"}</span><strong>Ver colección <i aria-hidden="true">→</i></strong></span>` : `<span class="collection-card-future">Nueva temporada MC</span>`}
      </span>`;

    if (isAvailable) {
      article.innerHTML = `<button type="button" data-open-collection="${collection.id}" aria-label="Ver colección ${collection.name}, ${relatedProducts.length} piezas">${content}</button>`;
    } else {
      article.innerHTML = `<div class="collection-card-shell">${content}</div>`;
    }
    return article;
  }

  function catalogHeader(collection, count, searchMode = false) {
    const header = document.createElement("div");
    header.className = "catalog-header";
    header.innerHTML = `
      <div>
        <button class="catalog-back" type="button" data-all-collections>← Todas las colecciones</button>
        <p class="collection-kicker">${searchMode ? "Resultados" : "Colección"}</p>
        <h3>${searchMode ? "Jerseys encontrados" : collection.name}</h3>
      </div>
      <p class="catalog-header-count">${count} ${count === 1 ? "pieza" : "piezas"}</p>`;
    return header;
  }

  function emptyCatalog() {
    const empty = document.createElement("div");
    empty.className = "catalog-empty";
    empty.innerHTML = `<h3>No encontramos jerseys con esa búsqueda.</h3><p>Prueba con otro nombre, temporada o equipo.</p><button type="button" data-all-collections>Ver todas las colecciones</button>`;
    return empty;
  }

  function revealRenderedCatalog() {
    requestAnimationFrame(() => {
      catalogView.classList.remove("is-changing");
      grid.querySelectorAll(".reveal").forEach((item) => item.classList.add("is-visible"));
    });
  }

  function renderCatalog() {
    const term = normalizeSearch(catalogState.searchTerm);
    catalogView.classList.add("is-changing");
    grid.replaceChildren();

    if (term) {
      const scope = catalogState.currentCollection
        ? collectionProducts(catalogState.currentCollection)
        : products;
      const matches = scope.filter((product) => matchesSearch(product, term));
      const current = collections.find((item) => item.id === catalogState.currentCollection);
      grid.className = "product-grid";
      grid.append(catalogHeader(current || { name: "Colecciones" }, matches.length, true));
      if (matches.length) matches.forEach((product, index) => grid.append(productCard(product, index)));
      else grid.append(emptyCatalog());
      catalogState.viewMode = "search";
      revealRenderedCatalog();
      return;
    }

    if (catalogState.currentCollection) {
      const collection = collections.find((item) => item.id === catalogState.currentCollection);
      const relatedProducts = collection ? collectionProducts(collection.id) : [];
      grid.className = "product-grid";
      if (collection) grid.append(catalogHeader(collection, relatedProducts.length));
      relatedProducts.forEach((product, index) => grid.append(productCard(product, index)));
      catalogState.viewMode = "collection";
    } else {
      grid.className = "collections-grid";
      collections.forEach((collection, index) => grid.append(collectionCover(collection, index)));
      catalogState.viewMode = "collections";
    }
    revealRenderedCatalog();
  }

  function setCardSide(media, product, side) {
    if (!hasTwoViews(product)) return;
    const image = media.querySelector("img");
    const label = media.querySelector(".side-label");
    const dots = media.querySelectorAll(".dots i");
    media.dataset.side = side;
    image.src = side === "frente" ? product.imagenFrente : product.imagenReverso;
    image.alt = `${product.nombre}, vista ${side}`;
    label.textContent = side === "frente" ? "Frente" : "Reverso";
    dots.forEach((dot, index) => dot.classList.toggle("active", index === (side === "frente" ? 0 : 1)));
    media.querySelector(".image-toggle").setAttribute("aria-label", `Mostrar ${side === "frente" ? "reverso" : "frente"} de ${product.nombre}`);
  }

  function toggleCardSide(media, product) {
    setCardSide(media, product, media.dataset.side === "frente" ? "reverso" : "frente");
  }

  function setupDragInteraction(surface, image, getProduct, getSide, setSide, onSideChange) {
    if (!window.PointerEvent || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gesture = null;
    let frame = 0;

    const paint = (progress, direction) => {
      const product = getProduct();
      if (!product || !hasTwoViews(product)) return;
      const targetSide = getSide() === "frente" ? "reverso" : "frente";
      const rotation = progress <= .5
        ? direction * progress * 180
        : -direction * (180 - progress * 180);
      const expectedImage = progress >= .5
        ? (targetSide === "frente" ? product.imagenFrente : product.imagenReverso)
        : (getSide() === "frente" ? product.imagenFrente : product.imagenReverso);
      if (image.getAttribute("src") !== expectedImage) image.src = expectedImage;
      image.style.transform = `perspective(1100px) rotateY(${rotation}deg) scale(${1 - Math.sin(progress * Math.PI) * .018})`;
      image.style.opacity = String(1 - Math.sin(progress * Math.PI) * .18);
    };

    const finish = (complete) => {
      if (!gesture) return;
      cancelAnimationFrame(frame);
      const product = getProduct();
      if (complete && product && hasTwoViews(product)) {
        setSide(getSide() === "frente" ? "reverso" : "frente");
        onSideChange();
      } else if (product) {
        image.src = getSide() === "frente" ? product.imagenFrente : product.imagenReverso;
      }
      surface.classList.remove("is-dragging");
      image.classList.add("is-settling");
      image.style.transform = "perspective(1100px) rotateY(0deg) scale(1)";
      image.style.opacity = "1";
      window.setTimeout(() => {
        image.classList.remove("is-settling");
        image.style.removeProperty("transform");
        image.style.removeProperty("opacity");
      }, 280);
      gesture = null;
    };

    surface.addEventListener("pointerdown", (event) => {
      const product = getProduct();
      if (!product || !hasTwoViews(product) || event.button > 0) return;
      gesture = { id: event.pointerId, startX: event.clientX, startY: event.clientY, progress: 0, horizontal: null };
    });
    surface.addEventListener("pointermove", (event) => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      if (gesture.horizontal === null && Math.hypot(dx, dy) > 7) {
        gesture.horizontal = Math.abs(dx) > Math.abs(dy) * 1.25;
        if (!gesture.horizontal) { gesture = null; return; }
        surface.setPointerCapture?.(event.pointerId);
        surface.classList.add("is-dragging");
      }
      if (!gesture?.horizontal) return;
      event.preventDefault();
      gesture.progress = Math.min(Math.abs(dx) / Math.max(surface.clientWidth * .5, 150), 1);
      const direction = dx < 0 ? -1 : 1;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => paint(gesture.progress, direction));
    });
    surface.addEventListener("pointerup", (event) => {
      if (!gesture || event.pointerId !== gesture.id) return;
      finish(Boolean(gesture.horizontal && gesture.progress >= .42));
    });
    surface.addEventListener("pointercancel", () => finish(false));
    surface.addEventListener("lostpointercapture", () => { if (gesture) finish(Boolean(gesture.horizontal && gesture.progress >= .42)); });
  }

  function setupHeroProduct() {
    const heroProducts = products.filter((item) => item.imagenFrente);
    const hero = document.querySelector("#hero-product");
    if (!heroProducts.length) { hero.hidden = true; return; }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paused = new Set(document.hidden ? ["hidden"] : []);
    if (document.documentElement.classList.contains("is-loading")) paused.add("loader");
    let index = Math.max(0, heroProducts.findIndex((item) => item.destacado));
    let currentLayer = heroProductCurrent;
    let nextLayer = heroProductNext;
    let currentImage = heroProductImage;
    let nextImage = heroProductNextImage;
    let transitioning = false;
    let timer = 0;
    let metadataTimer = 0;
    let finishTimer = 0;
    const preloads = new Map();

    const renderMetadata = () => {
      const product = heroProducts[index];
      hero.dataset.productId = product.id;
      hero.dataset.carouselIndex = String(index + 1);
      heroProductCount.textContent = `${String(index + 1).padStart(2, "0")} / ${String(heroProducts.length).padStart(2, "0")}`;
      heroProductName.textContent = product.equipo || product.nombre;
      heroProductType.textContent = product.tipo || product.categoria || "";
      heroProductType.hidden = !heroProductType.textContent;
      heroProductPrice.textContent = formatPrice(product.precio);
      heroProductPrice.hidden = product.precio == null;
    };

    const loadProductImage = (product) => {
      if (preloads.has(product.imagenFrente)) return preloads.get(product.imagenFrente);
      const pending = new Promise((resolve) => {
        const image = new Image();
        image.onload = resolve;
        image.onerror = resolve;
        image.src = product.imagenFrente;
        if (image.complete) resolve();
      });
      preloads.set(product.imagenFrente, pending);
      return pending;
    };

    const schedule = (delay = HERO_ROTATION_INTERVAL) => {
      window.clearTimeout(timer);
      if (reducedMotion || paused.size || transitioning) return;
      timer = window.setTimeout(advance, delay);
    };

    const advance = async () => {
      if (paused.size || transitioning) return;
      const nextIndex = (index + 1) % heroProducts.length;
      const nextProduct = heroProducts[nextIndex];
      await loadProductImage(nextProduct);
      if (paused.size || transitioning) { schedule(); return; }

      transitioning = true;
      nextImage.src = nextProduct.imagenFrente;
      nextImage.alt = `${nextProduct.nombre}, vista frente`;
      nextLayer.removeAttribute("aria-hidden");
      heroProductMeta.classList.add("is-changing");
      requestAnimationFrame(() => requestAnimationFrame(() => heroProductMedia.classList.add("is-transitioning")));

      metadataTimer = window.setTimeout(() => {
        index = nextIndex;
        renderMetadata();
        heroProductMeta.classList.remove("is-changing");
      }, HERO_TRANSITION_DURATION / 2);

      finishTimer = window.setTimeout(() => {
        heroProductMedia.classList.remove("is-transitioning");
        currentLayer.classList.remove("is-current");
        currentLayer.classList.add("is-next");
        currentLayer.setAttribute("aria-hidden", "true");
        nextLayer.classList.remove("is-next");
        nextLayer.classList.add("is-current");
        [currentLayer, nextLayer] = [nextLayer, currentLayer];
        [currentImage, nextImage] = [nextImage, currentImage];
        transitioning = false;
        loadProductImage(heroProducts[(index + 1) % heroProducts.length]);
        schedule();
      }, HERO_TRANSITION_DURATION);
    };

    const pause = (reason) => {
      paused.add(reason);
      window.clearTimeout(timer);
    };
    const resume = (reason) => { paused.delete(reason); schedule(650); };

    currentImage.src = heroProducts[index].imagenFrente;
    currentImage.alt = `${heroProducts[index].nombre}, vista frente`;
    renderMetadata();
    loadProductImage(heroProducts[(index + 1) % heroProducts.length]);
    const preloadRest = () => heroProducts.forEach(loadProductImage);
    if ("requestIdleCallback" in window) requestIdleCallback(preloadRest, { timeout: 2200 });
    else window.setTimeout(preloadRest, 900);

    hero.addEventListener("mouseenter", () => pause("hover"));
    hero.addEventListener("mouseleave", () => resume("hover"));
    hero.addEventListener("focusin", () => pause("focus"));
    hero.addEventListener("focusout", (event) => { if (!hero.contains(event.relatedTarget)) resume("focus"); });
    document.addEventListener("visibilitychange", () => document.hidden ? pause("hidden") : resume("hidden"));
    heroProductOpen.addEventListener("click", () => {
      pause("modal");
      openModal(heroProducts[index]);
    });
    heroCarousel = { pause, resume };
    schedule();
  }

  function initLoader() {
    const loader = document.querySelector("#site-loader");
    const progress = document.querySelector("#loader-progress");
    const loaderLogo = document.querySelector("#loader-logo");
    if (!loader || !progress) {
      document.documentElement.classList.remove("is-loading");
      heroCarousel?.resume("loader");
      return;
    }

    const startedAt = performance.now();
    let dismissed = false;
    const waitForImage = (image) => new Promise((resolve) => {
      if (!image) { resolve({ ok: false, source: "missing" }); return; }
      if (image.complete) { resolve({ ok: image.naturalWidth > 0, source: image.currentSrc || image.src }); return; }
      const finish = (ok) => resolve({ ok, source: image.currentSrc || image.src });
      image.addEventListener("load", () => finish(true), { once: true });
      image.addEventListener("error", () => finish(false), { once: true });
    });
    const preloadImage = (source) => new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve({ ok: true, source });
      image.onerror = () => resolve({ ok: false, source });
      image.src = source;
      if (image.complete) resolve({ ok: image.naturalWidth > 0, source });
    });
    const delay = (duration) => new Promise((resolve) => window.setTimeout(resolve, duration));

    const dismissLoader = () => {
      if (dismissed) return;
      dismissed = true;
      window.clearTimeout(window.__MC_LOADER_FAILSAFE__);
      progress.style.transform = "scaleX(1)";
      loader.classList.add("is-complete");
      window.setTimeout(() => {
        document.documentElement.classList.remove("is-loading");
        document.documentElement.classList.add("is-loaded");
        loader.classList.add("is-hidden");
        loader.setAttribute("aria-hidden", "true");
        heroCarousel?.resume("loader");
      }, LOADER_EXIT_DURATION * .72);
      window.setTimeout(() => loader.remove(), LOADER_EXIT_DURATION + 80);
    };

    progress.style.transform = "scaleX(.7)";
    const criticalAssets = Promise.all([
      preloadImage("./img/canchamc.png"),
      waitForImage(heroProductImage),
      waitForImage(loaderLogo)
    ]).then((results) => {
      results.filter((result) => !result.ok).forEach((result) => console.warn("MC loader: recurso crítico no disponible", result.source));
    });
    const minimumDisplay = delay(LOADER_MINIMUM_DURATION);
    const safetyTimeout = delay(LOADER_FAILSAFE_DURATION);

    Promise.race([
      Promise.all([criticalAssets, minimumDisplay]),
      safetyTimeout
    ]).then(async () => {
      const remainingMinimum = Math.max(0, LOADER_MINIMUM_DURATION - (performance.now() - startedAt));
      if (remainingMinimum) await delay(remainingMinimum);
      progress.style.transform = "scaleX(1)";
      await delay(190);
      dismissLoader();
    }).catch(dismissLoader);
  }

  function openModal(product) {
    activeProduct = product;
    selectedSize = null;
    modalSide = product.imagenFrente ? "frente" : "reverso";
    lastFocusedElement = document.activeElement;
    modalTitle.textContent = product.nombre;
    modalPieceNumber.textContent = `Pieza ${String(products.indexOf(product) + 1).padStart(2, "0")} / ${String(products.length).padStart(2, "0")}`;
    modalMeta.textContent = [product.equipo, product.categoria, product.tipo].filter(Boolean).join(" · ");
    const rows = [];
    if (product.temporada) rows.push(`<div><span>Temporada</span><strong>${product.temporada}</strong></div>`);
    if (product.precio != null) rows.push(`<div class="modal-price-row"><span>Precio</span><strong>${formatPrice(product.precio)}</strong></div>`);
    if (product.tallas.length) rows.push(`<div class="modal-sizes-row" role="group" aria-labelledby="modal-sizes-label"><span id="modal-sizes-label">Selecciona tu talla</span><div class="modal-size-list">${product.tallas.map((size) => `<button type="button" data-select-size="${size}" aria-pressed="false">${size}</button>`).join("")}</div></div>`);
    modalInfo.innerHTML = rows.join("");
    updateModalImage();
    modalViews.hidden = !hasTwoViews(product);
    modalDragSurface.classList.toggle("can-drag", hasTwoViews(product));
    modalDragSurface.querySelector(".modal-drag-hint").hidden = !hasTwoViews(product);
    modalSizeHelp.textContent = "Selecciona una talla para continuar";
    modalSizeHelp.classList.remove("is-selected");
    configureWhatsappLink(modalWhatsapp, product, selectedSize);
    modal.hidden = false;
    document.body.classList.add("modal-open");
    requestAnimationFrame(() => {
      modal.classList.add("is-open");
      modal.querySelector(".modal-close").focus();
    });
  }

  function selectSize(size) {
    if (!activeProduct || !activeProduct.tallas.includes(size)) return;
    selectedSize = size;
    const buttons = modalInfo.querySelectorAll("[data-select-size]");
    buttons.forEach((button) => {
      const isSelected = button.dataset.selectSize === size;
      button.setAttribute("aria-pressed", String(isSelected));
      button.classList.remove("is-confirmed");
      if (isSelected) requestAnimationFrame(() => button.classList.add("is-confirmed"));
    });
    modalSizeHelp.textContent = `Talla seleccionada: ${size}`;
    modalSizeHelp.classList.add("is-selected");
    modalInfo.querySelector(".modal-sizes-row")?.classList.remove("needs-size");
    configureWhatsappLink(modalWhatsapp, activeProduct, selectedSize);
  }

  function handleModalWhatsapp(event) {
    if (!activeProduct || selectedSize) {
      handleUnconfiguredWhatsapp(event);
      return;
    }
    event.preventDefault();
    modalSizeHelp.textContent = "Selecciona una talla primero.";
    const sizeRow = modalInfo.querySelector(".modal-sizes-row");
    sizeRow?.classList.remove("needs-size");
    requestAnimationFrame(() => sizeRow?.classList.add("needs-size"));
  }

  function updateModalImage() {
    const src = modalSide === "frente" ? activeProduct.imagenFrente : activeProduct.imagenReverso;
    modalImage.src = src || primaryImage(activeProduct);
    modalImage.alt = `${activeProduct.nombre}, vista ${modalSide}`;
    modalViewButtons.forEach((button) => {
      const isActive = button.dataset.modalSide === modalSide;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    heroCarousel?.resume("modal");
    selectedSize = null;
    window.setTimeout(() => {
      modal.hidden = true;
      lastFocusedElement?.focus();
    }, 220);
  }

  function trapFocus(event) {
    if (event.key !== "Tab" || modal.hidden) return;
    const focusable = [...modal.querySelectorAll('button:not([hidden]), a[href]:not([aria-disabled="true"])')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  function setupMenu() {
    const header = document.querySelector(".site-header");
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".main-nav");
    const close = () => { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Abrir menú"); };
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    window.addEventListener("scroll", () => header.classList.toggle("is-scrolled", window.scrollY > 24), { passive: true });
  }

  function setupReveals() {
    const items = document.querySelectorAll(".reveal");
    if (!('IntersectionObserver' in window)) { items.forEach((item) => item.classList.add("is-visible")); return; }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    items.forEach((item) => observer.observe(item));
  }

  function initMobileNavigation() {
    const mobileNav = document.querySelector("#mobile-nav");
    if (!mobileNav) return;
    const navItems = [...mobileNav.querySelectorAll("[data-mobile-target]")];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const setMobileNavActive = (target) => {
      navItems.forEach((item) => {
        const active = item.dataset.mobileTarget === target;
        item.classList.toggle("is-active", active);
        if (active && target !== "search") item.setAttribute("aria-current", "page");
        else item.removeAttribute("aria-current");
      });
    };

    const scrollToMobileTarget = (target) => {
      const destination = target === "home"
        ? document.querySelector(".hero")
        : target === "collection"
          ? document.querySelector("#coleccion")
          : catalogSearch;
      if (!destination) return;
      destination.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: target === "search" ? "center" : "start" });
      setMobileNavActive(target);
      if (target === "search") {
        window.setTimeout(() => catalogSearch.focus({ preventScroll: true }), reducedMotion.matches ? 0 : 380);
      }
    };

    mobileNav.addEventListener("click", (event) => {
      const item = event.target.closest("[data-mobile-target]");
      if (item) scrollToMobileTarget(item.dataset.mobileTarget);
    });
    catalogSearch.addEventListener("focus", () => {
      document.body.classList.add("mobile-nav-keyboard-hidden");
      setMobileNavActive("search");
    });
    catalogSearch.addEventListener("blur", () => document.body.classList.remove("mobile-nav-keyboard-hidden"));

    if ("IntersectionObserver" in window) {
      const heroSection = document.querySelector(".hero");
      const collectionSection = document.querySelector("#coleccion");
      const spy = new IntersectionObserver(() => {
        if (document.activeElement === catalogSearch) return;
        const catalogPosition = collectionSection.getBoundingClientRect();
        const catalogIsCurrent = catalogPosition.top <= window.innerHeight * .45 && catalogPosition.bottom > window.innerHeight * .25;
        setMobileNavActive(catalogIsCurrent ? "collection" : "home");
      }, { rootMargin: "-25% 0px -60%", threshold: [0, .1] });
      spy.observe(heroSection);
      spy.observe(collectionSection);
    }
  }

  grid.addEventListener("click", (event) => {
    const collectionButton = event.target.closest("[data-open-collection]");
    if (collectionButton) {
      const collection = collections.find((item) => item.id === collectionButton.dataset.openCollection);
      if (!collection || collection.status !== "available" || !collectionProducts(collection.id).length) return;
      catalogState.currentCollection = collection.id;
      catalogState.searchTerm = "";
      catalogSearch.value = "";
      catalogSearchClear.hidden = true;
      renderCatalog();
      return;
    }
    if (event.target.closest("[data-all-collections]")) {
      catalogState.currentCollection = null;
      catalogState.searchTerm = "";
      catalogSearch.value = "";
      catalogSearchClear.hidden = true;
      renderCatalog();
      return;
    }
    const button = event.target.closest("[data-open-product]");
    if (!button) return;
    const product = products.find((item) => item.id === button.dataset.openProduct);
    if (product) openModal(product);
  });
  document.querySelectorAll("[data-close-modal]").forEach((element) => element.addEventListener("click", closeModal));
  modalViewButtons.forEach((button) => button.addEventListener("click", () => { modalSide = button.dataset.modalSide; updateModalImage(); }));
  modalInfo.addEventListener("click", (event) => {
    const button = event.target.closest("[data-select-size]");
    if (button) selectSize(button.dataset.selectSize);
  });
  catalogSearch.addEventListener("input", () => {
    catalogState.searchTerm = catalogSearch.value;
    catalogSearchClear.hidden = !catalogSearch.value;
    renderCatalog();
  });
  catalogSearchClear.addEventListener("click", () => {
    catalogSearch.value = "";
    catalogState.searchTerm = "";
    catalogSearchClear.hidden = true;
    renderCatalog();
    catalogSearch.focus();
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); trapFocus(event); });
  document.querySelectorAll("[data-whatsapp-general]").forEach((link) => { configureWhatsappLink(link); link.addEventListener("click", handleUnconfiguredWhatsapp); });
  modalWhatsapp.addEventListener("click", handleModalWhatsapp);
  document.querySelector("#current-year").textContent = new Date().getFullYear();
  configureOrderLinks();
  document.querySelector("#product-count").textContent = String(products.length);
  renderCatalog();
  setupHeroProduct();
  setupDragInteraction(modalDragSurface, modalImage, () => activeProduct, () => modalSide, (side) => { modalSide = side; }, updateModalImage);
  setupMenu();
  setupReveals();
  initMobileNavigation();
  initLoader();
})();
