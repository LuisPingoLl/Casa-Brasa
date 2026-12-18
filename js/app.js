/**
 * Punto Criollo — Restaurante Campestre
 * Lógica interactiva, validación segura, accesibilidad WAI-ARIA, pre-orden y envío por WhatsApp.
 */
(function () {
  "use strict";

  const DATA = window.RESTAURANT_DATA;
  const STORAGE_KEY = "punto_criollo_reservations_v1";
  const MENU_STATE_KEY = "punto_criollo_menu_state_v1";
  const RETENTION_DAYS = 7;
  const SUBMIT_COOLDOWN_MS = 5000;

  const state = {
    activeCategory: "all",
    activeFilter: "all",
    searchQuery: "",
    selectedTime: "",
    lastConfirmedReservation: null,
    activeGalleryIndex: -1,
    lastFocusedElement: null,
    preorderItems: [],
    lastReservationSubmitAt: 0,
  };

  /* ------------------------------------------------------------------------
     Utilidades
     ------------------------------------------------------------------------ */
  function qs(selector, root = document) {
    return root.querySelector(selector);
  }

  function qsa(selector, root = document) {
    return Array.from(root.querySelectorAll(selector));
  }

  function formatPrice(amount) {
    const num = Number(amount);
    return Number.isInteger(num) ? `S/ ${num}` : `S/ ${num.toFixed(2)}`;
  }

  function timeToMinutes(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  }

  function formatTime12h(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const suffix = h >= 12 ? "p. m." : "a. m.";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return "";
    const [y, m, d] = isoDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("es-PE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function escapeICS(value) {
    return String(value || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r\n|\r|\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }

  function formatICSLocalDateTime(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    const hh = String(dateObj.getHours()).padStart(2, "0");
    const mm = String(dateObj.getMinutes()).padStart(2, "0");
    return `${y}${m}${d}T${hh}${mm}00`;
  }

  function generateReservationCode(existingList) {
    const used = new Set(existingList.map((r) => r.code));
    const prefix = DATA.brand.reservationPrefix || "PC";
    for (let i = 0; i < 20; i += 1) {
      let rand = 0;
      if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        rand = 1000 + (buf[0] % 9000);
      } else {
        rand = Math.floor(1000 + Math.random() * 9000);
      }
      const code = `${prefix}-${rand}`;
      if (!used.has(code)) return code;
    }
    return `${prefix}-${Date.now().toString().slice(-4)}`;
  }

  function buildWhatsAppUrl(messageText) {
    return `https://wa.me/${DATA.brand.whatsapp}?text=${encodeURIComponent(messageText)}`;
  }

  function openExternalSafe(url) {
    const win = window.open(url, "_blank", "noopener,noreferrer");
    return Boolean(win);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  function isValidPeruvianPhone(raw) {
    const digits = raw.replace(/\D/g, "");
    // Rechaza secuencias repetidas como 000000000 o 1111111
    if (/^(\d)\1+$/.test(digits)) return false;
    // Móvil peruano: 9XXXXXXXX (9 dígitos) o +51 9XXXXXXXX (11 dígitos)
    if (digits.length === 9 && digits.startsWith("9")) return true;
    if (digits.length === 11 && digits.startsWith("519")) return true;
    // Teléfono fijo regional (ej. 074XXXXXX o 74XXXXXX)
    if (digits.length >= 7 && digits.length <= 12) return true;
    return false;
  }

  /* ------------------------------------------------------------------------
     Utilidades de Accesibilidad (Focus Trap + Inert)
     ------------------------------------------------------------------------ */
  function setBackgroundInert(isInert, excludeHeader = false) {
    const targets = [qs("#main-content"), qs("#site-footer")];
    if (!excludeHeader) targets.push(qs("#site-header"));
    targets.forEach((el) => {
      if (!el) return;
      if ("inert" in el) {
        el.inert = isInert;
      } else if (isInert) {
        el.setAttribute("aria-hidden", "true");
      } else {
        el.removeAttribute("aria-hidden");
      }
    });
  }

  function handleFocusTrap(e, containerEl) {
    if (e.key !== "Tab") return;
    const focusables = qsa(
      'a[href], button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      containerEl
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ------------------------------------------------------------------------
     Hidratación desde DATA (Fuente única de verdad)
     ------------------------------------------------------------------------ */
  function hydrateBrandAndLocation() {
    qsa("[data-brand='phoneDisplay']").forEach((el) => {
      el.textContent = DATA.brand.phoneDisplay;
    });
    qsa("[data-brand='phoneHref']").forEach((el) => {
      el.setAttribute("href", `tel:+${DATA.brand.phoneRaw}`);
    });
    qsa("[data-brand='emailHref']").forEach((el) => {
      el.setAttribute("href", `mailto:${DATA.brand.email}`);
      el.textContent = DATA.brand.email;
    });
    qsa("[data-location='addressFull']").forEach((el) => {
      el.textContent = `${DATA.location.addressLine1} · ${DATA.location.reference}`;
    });
    qsa("[data-location='googleMapsUrl']").forEach((el) => {
      el.setAttribute("href", DATA.location.googleMapsUrl);
    });
    qsa("[data-location='wazeUrl']").forEach((el) => {
      el.setAttribute("href", DATA.location.wazeUrl);
    });
  }

  /* ------------------------------------------------------------------------
     Estado Abierto / Cerrado, Feriados y Horarios
     ------------------------------------------------------------------------ */
  function getScheduleForDate(isoDate) {
    const special = Array.isArray(DATA.specialDates)
      ? DATA.specialDates.find((item) => item.date === isoDate)
      : null;
    if (special) return { ...special, isSpecial: true };

    const [y, m, d] = isoDate.split("-").map(Number);
    const dayIdx = new Date(y, m - 1, d).getDay();
    const regular = DATA.schedule.find((item) => item.dayIndex === dayIdx);
    return regular ? { ...regular, isSpecial: false } : null;
  }

  function findNextOpenDay(fromDayIdx) {
    for (let offset = 1; offset <= 7; offset += 1) {
      const idx = (fromDayIdx + offset) % 7;
      const item = DATA.schedule.find((s) => s.dayIndex === idx);
      if (item && !item.closed) {
        return offset === 1
          ? `mañana ${formatTime12h(item.open)}`
          : `${item.day} ${formatTime12h(item.open)}`;
      }
    }
    return "";
  }

  function updateScheduleStatus() {
    const now = new Date();
    const todayIso = getTodayISO();
    const todayIdx = now.getDay();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    const todaySchedule = getScheduleForDate(todayIso);
    const statusPill = qs("#header-status-pill");
    const statusText = qs("#header-status-text");
    const heroHours = qs("#hero-today-hours");

    if (todaySchedule && statusPill && statusText) {
      if (heroHours) {
        heroHours.textContent = todaySchedule.closed
          ? "Cerrado hoy"
          : `${todaySchedule.label} (Lunes a Domingo)`;
      }

      const openMins = timeToMinutes(todaySchedule.open || "09:00");
      let closeMins = timeToMinutes(todaySchedule.close || "19:00");
      if (closeMins <= openMins) closeMins += 24 * 60;

      const isOpen =
        !todaySchedule.closed && currentMins >= openMins && currentMins < closeMins;

      if (isOpen) {
        statusPill.classList.remove("is-closed");
        statusText.textContent = `Abierto ahora · Hasta ${formatTime12h(todaySchedule.close)}`;
      } else {
        statusPill.classList.add("is-closed");
        if (!todaySchedule.closed && currentMins < openMins) {
          statusText.textContent = `Cerrado · Abre ${formatTime12h(todaySchedule.open)}`;
        } else {
          const nextOpen = findNextOpenDay(todayIdx);
          statusText.textContent = nextOpen
            ? `Cerrado · Abre ${nextOpen}`
            : "Cerrado temporalmente";
        }
      }
    }
  }

  function initScheduleAndStatus() {
    updateScheduleStatus();
    window.setInterval(updateScheduleStatus, 60000);

    const todayIdx = new Date().getDay();
    const table = qs("#schedule-table");
    if (table) {
      table.innerHTML = "";
      DATA.schedule.forEach((row) => {
        const tr = document.createElement("tr");
        if (row.dayIndex === todayIdx) {
          tr.classList.add("is-today");
        }
        const tdDay = document.createElement("td");
        tdDay.textContent = row.dayIndex === todayIdx ? `${row.day} (Hoy)` : row.day;

        const tdHours = document.createElement("td");
        tdHours.textContent = row.closed ? "Cerrado" : row.label;

        tr.append(tdDay, tdHours);
        table.appendChild(tr);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Navegación Sticky, Drawer Móvil (Focus Trap) y Scroll Spy
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const header = qs("#site-header");
    const toggleBtn = qs("#nav-toggle");
    const drawer = qs("#mobile-drawer");
    const mobileLinks = qsa("a", drawer);

    window.addEventListener(
      "scroll",
      () => {
        header.classList.toggle("is-scrolled", window.scrollY > 12);
      },
      { passive: true }
    );

    function closeDrawer(restoreFocus = false) {
      if (!drawer.classList.contains("is-open")) return;
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("no-scroll");
      setBackgroundInert(false, true);
      if (restoreFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener("click", () => {
      const isOpen = drawer.classList.toggle("is-open");
      drawer.setAttribute("aria-hidden", String(!isOpen));
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      document.body.classList.toggle("no-scroll", isOpen);
      setBackgroundInert(isOpen, true);
      if (isOpen && mobileLinks.length) {
        mobileLinks[0].focus();
      }
    });

    mobileLinks.forEach((link) => {
      link.addEventListener("click", () => closeDrawer(false));
    });

    if (typeof window.matchMedia === "function") {
      const desktopMq = window.matchMedia("(min-width: 921px)");
      desktopMq.addEventListener("change", (e) => {
        if (e.matches) closeDrawer(false);
      });
    }

    document.addEventListener("keydown", (e) => {
      if (!drawer.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        closeDrawer(true);
      } else {
        handleFocusTrap(e, drawer);
      }
    });

    const navAnchors = qsa("#nav-links a");
    const sections = navAnchors
      .map((a) => qs(a.getAttribute("href")))
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              navAnchors.forEach((a) => {
                a.classList.toggle("is-active", a.getAttribute("href") === `#${entry.target.id}`);
              });
            }
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach((sec) => observer.observe(sec));
    }
  }

  /* ------------------------------------------------------------------------
     La Carta / Menú Interactivo (Conteo, Limpiar, Agrupación e Impresión)
     ------------------------------------------------------------------------ */
  function saveMenuState() {
    try {
      sessionStorage.setItem(
        MENU_STATE_KEY,
        JSON.stringify({
          activeCategory: state.activeCategory,
          activeFilter: state.activeFilter,
          searchQuery: state.searchQuery,
        })
      );
    } catch {
      // Ignora si sessionStorage está restringido
    }
  }

  function restoreMenuState() {
    try {
      const raw = sessionStorage.getItem(MENU_STATE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved.activeCategory === "string") {
        state.activeCategory = saved.activeCategory;
      }
      if (saved && typeof saved.activeFilter === "string") {
        state.activeFilter = saved.activeFilter;
      }
      if (saved && typeof saved.searchQuery === "string") {
        state.searchQuery = saved.searchQuery;
      }
    } catch {
      // Ignora
    }
  }

  function initMenu() {
    restoreMenuState();

    const tabsContainer = qs("#menu-tabs");
    const filterButtons = qsa("#diet-filters .chip-btn");
    const searchInput = qs("#menu-search");
    const clearSearchBtn = qs("#clear-menu-search");
    const resetFiltersBtn = qs("#reset-menu-filters");
    const printBtn = qs("#print-menu-btn");

    const categories = [{ id: "all", label: "Toda la Carta" }, ...DATA.menuCategories];
    tabsContainer.innerHTML = "";

    function syncControlStates() {
      qsa(".tab-btn", tabsContainer).forEach((b) => {
        const active = b.dataset.category === state.activeCategory;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
        b.tabIndex = active ? 0 : -1;
      });
      filterButtons.forEach((b) => {
        b.classList.toggle("is-active", b.dataset.filter === state.activeFilter);
      });
      searchInput.value = state.searchQuery;
      clearSearchBtn.hidden = !state.searchQuery;
    }

    function selectCategory(categoryId) {
      state.activeCategory = categoryId;
      syncControlStates();
      saveMenuState();
      renderMenuGrid();
    }

    categories.forEach((cat, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isSelected = cat.id === state.activeCategory;
      btn.className = `tab-btn${isSelected ? " is-active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-controls", "menu-grid");
      btn.setAttribute("aria-selected", String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
      btn.dataset.category = cat.id;
      btn.textContent = cat.label;

      btn.addEventListener("click", () => selectCategory(cat.id));

      btn.addEventListener("keydown", (e) => {
        const tabs = qsa(".tab-btn", tabsContainer);
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;

        if (nextIdx !== null) {
          e.preventDefault();
          tabs[nextIdx].focus();
          selectCategory(tabs[nextIdx].dataset.category);
        }
      });

      tabsContainer.appendChild(btn);
    });

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeFilter = btn.dataset.filter;
        syncControlStates();
        saveMenuState();
        renderMenuGrid();
      });
    });

    searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      clearSearchBtn.hidden = !state.searchQuery;
      saveMenuState();
      renderMenuGrid();
    });

    clearSearchBtn.addEventListener("click", () => {
      state.searchQuery = "";
      syncControlStates();
      saveMenuState();
      renderMenuGrid();
      searchInput.focus();
    });

    resetFiltersBtn.addEventListener("click", () => {
      state.activeCategory = "all";
      state.activeFilter = "all";
      state.searchQuery = "";
      syncControlStates();
      saveMenuState();
      renderMenuGrid();
    });

    printBtn.addEventListener("click", () => {
      state.activeCategory = "all";
      state.activeFilter = "all";
      state.searchQuery = "";
      syncControlStates();
      renderMenuGrid();
      window.print();
    });

    syncControlStates();
    renderMenuGrid();
  }

  function createDishCard(item) {
    const tagLabels = {
      chef: { text: "Recomendado", cls: "tag--chef" },
      compartir: { text: "Para Compartir", cls: "tag--share" },
    };

    const card = document.createElement("article");
    card.className = "dish-card";

    if (item.image) {
      const picture = document.createElement("picture");
      if (item.imageAvif) {
        const srcAvif = document.createElement("source");
        srcAvif.srcset = item.imageAvif;
        srcAvif.type = "image/avif";
        picture.appendChild(srcAvif);
      }
      if (item.imageWebp) {
        const srcWebp = document.createElement("source");
        srcWebp.srcset = item.imageWebp;
        srcWebp.type = "image/webp";
        picture.appendChild(srcWebp);
      }
      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;
      img.width = 100;
      img.height = 100;
      img.className = "dish-thumb";
      img.loading = "lazy";
      img.decoding = "async";
      picture.appendChild(img);
      card.appendChild(picture);
    }

    const body = document.createElement("div");
    body.className = "dish-body";

    const top = document.createElement("div");
    top.className = "dish-top";

    const title = document.createElement("h3");
    title.className = "dish-name";
    title.textContent = item.name;
    top.appendChild(title);

    const hasSinglePrice = Array.isArray(item.prices) && item.prices.length === 1;
    if (hasSinglePrice) {
      const priceEl = document.createElement("span");
      priceEl.className = "dish-price";
      priceEl.textContent = formatPrice(item.prices[0].amount);
      top.appendChild(priceEl);
    } else if (item.priceText) {
      const priceEl = document.createElement("span");
      priceEl.className = "dish-price";
      priceEl.textContent = item.priceText;
      top.appendChild(priceEl);
    }

    body.appendChild(top);

    if (Array.isArray(item.prices) && item.prices.length > 1) {
      const pricesWrap = document.createElement("div");
      pricesWrap.className = "dish-prices";
      item.prices.forEach((p) => {
        const pill = document.createElement("span");
        pill.className = "price-pill";
        const lbl = document.createElement("span");
        lbl.textContent = `${p.label}:`;
        pill.append(lbl, document.createTextNode(` ${formatPrice(p.amount)}`));
        pricesWrap.appendChild(pill);
      });
      body.appendChild(pricesWrap);
    }

    const desc = document.createElement("p");
    desc.className = "dish-desc";
    desc.textContent = item.description;
    body.appendChild(desc);

    const meta = document.createElement("div");
    meta.className = "dish-meta";

    const tagsWrap = document.createElement("div");
    tagsWrap.className = "dish-tags";
    item.tags.forEach((t) => {
      const info = tagLabels[t];
      if (!info) return;
      const badge = document.createElement("span");
      badge.className = `tag ${info.cls}`;
      badge.textContent = info.text;
      tagsWrap.appendChild(badge);
    });

    if (item.barInquiry) {
      const barLink = document.createElement("a");
      barLink.href = buildWhatsAppUrl(
        `Hola Punto Criollo, quisiera consultar disponibilidad y precios de ${item.name}.`
      );
      barLink.target = "_blank";
      barLink.rel = "noopener noreferrer";
      barLink.className = "dish-bar-link";
      barLink.textContent = "Consultar en WhatsApp ↗";
      tagsWrap.appendChild(barLink);
    }

    const allergens = document.createElement("span");
    allergens.className = "dish-allergens";
    allergens.textContent =
      item.allergens && item.allergens !== "Libre de alérgenos mayores"
        ? `Nota: ${item.allergens}`
        : "Sin alérgenos mayores añadidos";

    meta.append(tagsWrap, allergens);
    body.appendChild(meta);
    card.appendChild(body);
    return card;
  }

  function renderMenuGrid() {
    const grid = qs("#menu-grid");
    const countEl = qs("#menu-results-count");
    const resetBtn = qs("#reset-menu-filters");
    grid.innerHTML = "";

    const filtered = DATA.menuItems.filter((item) => {
      const matchCat =
        state.activeCategory === "all" || item.category === state.activeCategory;
      const matchFilter =
        state.activeFilter === "all" || item.tags.includes(state.activeFilter);
      const matchQuery =
        !state.searchQuery ||
        item.name.toLowerCase().includes(state.searchQuery) ||
        item.description.toLowerCase().includes(state.searchQuery);
      return matchCat && matchFilter && matchQuery;
    });

    const catObj = DATA.menuCategories.find((c) => c.id === state.activeCategory);
    const catName = catObj ? catObj.label : "Toda la Carta";
    const isFiltered =
      state.activeCategory !== "all" || state.activeFilter !== "all" || Boolean(state.searchQuery);

    if (countEl) {
      countEl.textContent = `Mostrando ${filtered.length} ${
        filtered.length === 1 ? "opción" : "opciones"
      } en ${catName}`;
    }
    if (resetBtn) {
      resetBtn.classList.toggle("is-hidden", !isFiltered);
    }

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "menu-empty";
      empty.textContent =
        "No encontramos platos que coincidan con tu búsqueda. Prueba limpiar los filtros.";
      grid.appendChild(empty);
      return;
    }

    if (state.activeCategory === "all" && !state.searchQuery && state.activeFilter === "all") {
      DATA.menuCategories.forEach((cat) => {
        const groupItems = filtered.filter((item) => item.category === cat.id);
        if (!groupItems.length) return;
        const heading = document.createElement("h3");
        heading.className = "menu-category-heading";
        heading.textContent = cat.label;
        grid.appendChild(heading);
        groupItems.forEach((item) => grid.appendChild(createDishCard(item)));
      });
    } else {
      filtered.forEach((item) => grid.appendChild(createDishCard(item)));
    }
  }

  /* ------------------------------------------------------------------------
     Espacios, Galería (Lightbox con Focus Trap) y Opiniones Reales
     ------------------------------------------------------------------------ */
  function renderReviewsList(reviewsData, ratingVal, reviewCountVal) {
    const reviewsGrid = qs("#reviews-grid");
    const summaryPill = qs("#reviews-summary-pill");
    const heroRating = qs("#hero-rating-val");
    const heroCount = qs("#hero-review-count");

    if (ratingVal && reviewCountVal) {
      if (summaryPill) {
        summaryPill.innerHTML = "";
        const stars = document.createElement("span");
        stars.className = "stars";
        stars.setAttribute("aria-hidden", "true");
        stars.textContent = "★★★★☆";
        const label = document.createElement("span");
        label.textContent = `${ratingVal} / 5 en Google Maps · ${reviewCountVal} opiniones reales`;
        summaryPill.append(stars, label);
      }
      if (heroRating) heroRating.textContent = `${ratingVal} / 5 en Google Maps`;
      if (heroCount) heroCount.textContent = `${reviewCountVal} opiniones reales`;
    }

    if (!reviewsGrid) return;
    reviewsGrid.innerHTML = "";

    if (Array.isArray(reviewsData) && reviewsData.length > 0) {
      reviewsGrid.classList.add("reviews-grid");
      reviewsData.forEach((rev) => {
        const card = document.createElement("article");
        card.className = "review-card";

        const top = document.createElement("div");
        const stars = document.createElement("div");
        stars.className = "stars";
        stars.setAttribute("aria-label", `${rev.rating} de 5 estrellas`);
        const starsVisual = document.createElement("span");
        starsVisual.setAttribute("aria-hidden", "true");
        starsVisual.textContent = "★".repeat(rev.rating) + "☆".repeat(Math.max(0, 5 - rev.rating));
        stars.appendChild(starsVisual);

        const text = document.createElement("p");
        text.className = "review-text";
        text.textContent = `“${rev.text}”`;
        top.append(stars, text);

        const authorRow = document.createElement("div");
        authorRow.className = "review-author";
        const left = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = rev.author;
        const role = document.createElement("span");
        role.textContent = rev.role;
        left.append(strong, role);

        const date = document.createElement("span");
        date.className = "review-date";
        date.textContent = rev.date;

        authorRow.append(left, date);
        card.append(top, authorRow);
        reviewsGrid.appendChild(card);
      });
    } else {
      reviewsGrid.classList.remove("reviews-grid");
      const box = document.createElement("div");
      box.className = "reviews-empty-card";
      const h3 = document.createElement("h3");
      h3.textContent = "Consulta nuestras opiniones reales en Google Maps";
      const p = document.createElement("p");
      p.textContent =
        "Lee las reseñas, puntuaciones y fotos reales directamente en nuestra ficha oficial de Google Maps.";
      const actions = document.createElement("div");
      actions.className = "reviews-cta";
      const link = document.createElement("a");
      link.href = DATA.location.googleMapsUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "btn btn--primary btn--sm";
      link.textContent = "Ver reseñas reales en Google Maps ↗";
      actions.appendChild(link);
      box.append(h3, p, actions);
      reviewsGrid.appendChild(box);
    }
  }

  function initSpacesReviewsAndGallery() {
    const spacesGrid = qs("#spaces-grid");
    if (spacesGrid) {
      spacesGrid.innerHTML = "";
      DATA.zones.forEach((z) => {
        const card = document.createElement("article");
        card.className = "space-card";
        const h3 = document.createElement("h3");
        h3.textContent = z.name;
        const p = document.createElement("p");
        p.textContent = z.desc;
        card.append(h3, p);
        spacesGrid.appendChild(card);
      });
    }

    renderReviewsList(DATA.reviews, DATA.brand.rating, DATA.brand.reviewCount);

    // Sincronización en vivo opcional si se configura Cloudflare Worker en DATA.integrations.reviewsApiUrl
    if (DATA.integrations && DATA.integrations.reviewsApiUrl) {
      fetch(DATA.integrations.reviewsApiUrl)
        .then((r) => (r.ok ? r.json() : null))
        .then((live) => {
          if (live && Array.isArray(live.reviews) && live.reviews.length) {
            renderReviewsList(
              live.reviews,
              live.rating || DATA.brand.rating,
              live.reviewCount || DATA.brand.reviewCount
            );
          }
        })
        .catch(() => {
          // Mantiene reseñas locales si falla la red
        });
    }

    // Lightbox accesible con focus trap y navegación
    const galleryItems = qsa(".gallery-item");
    const lightbox = qs("#gallery-lightbox");
    const lbImg = qs("#lightbox-img");
    const lbCaption = qs("#lightbox-caption");
    const lbClose = qs("#lightbox-close");
    const lbPrev = qs("#lightbox-prev");
    const lbNext = qs("#lightbox-next");

    function showGalleryAt(index) {
      if (!galleryItems.length) return;
      const normalized = (index + galleryItems.length) % galleryItems.length;
      state.activeGalleryIndex = normalized;
      const btn = galleryItems[normalized];
      lbImg.src = btn.dataset.full;
      lbImg.alt = btn.dataset.caption;
      lbCaption.textContent = btn.dataset.caption;
    }

    function openLightbox(index, triggerEl) {
      state.lastFocusedElement = triggerEl;
      showGalleryAt(index);
      lightbox.classList.add("is-open");
      document.body.classList.add("no-scroll");
      setBackgroundInert(true);
      lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox.classList.contains("is-open")) return;
      lightbox.classList.remove("is-open");
      lbImg.removeAttribute("src");
      document.body.classList.remove("no-scroll");
      setBackgroundInert(false);
      if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
        state.lastFocusedElement.focus();
      }
    }

    galleryItems.forEach((btn, index) => {
      btn.addEventListener("click", () => openLightbox(index, btn));
    });

    lbClose.addEventListener("click", closeLightbox);
    lbPrev.addEventListener("click", () => showGalleryAt(state.activeGalleryIndex - 1));
    lbNext.addEventListener("click", () => showGalleryAt(state.activeGalleryIndex + 1));

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") showGalleryAt(state.activeGalleryIndex - 1);
      else if (e.key === "ArrowRight") showGalleryAt(state.activeGalleryIndex + 1);
      else handleFocusTrap(e, lightbox);
    });
  }

  /* ------------------------------------------------------------------------
     Sistema de Reservas Online (WhatsApp Directo + Pre-orden + Minimización PII)
     ------------------------------------------------------------------------ */
  function loadSavedReservations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const today = getTodayISO();
      const cutoff = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
      const valid = parsed.filter((item) => {
        if (!item || !item.date) return false;
        if (item.date < today) return false;
        const created = Date.parse(item.createdAt || "");
        return Number.isNaN(created) || created >= cutoff;
      });
      if (valid.length !== parsed.length) {
        saveReservations(valid);
      }
      return valid;
    } catch {
      return [];
    }
  }

  function saveReservations(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignora si el almacenamiento local está restringido
    }
  }

  function formatReservationWhatsAppMsg(r) {
    const lines = [
      `Hola *${DATA.brand.name}*, deseo confirmar mi reserva *${r.code}*:`,
      `• Titular: ${r.name}`,
      `• Teléfono: ${r.phone}`,
      `• Fecha: ${formatDisplayDate(r.date)} (${r.date})`,
      `• Hora: ${formatTime12h(r.time)} (${r.time} h)`,
      `• Personas: ${r.guests}`,
      `• Ambiente: ${r.zoneLabel}`,
      `• Ocasión: ${r.occasion}`,
    ];
    if (Array.isArray(r.preorder) && r.preorder.length) {
      const dishesTxt = r.preorder
        .map((p) => `${p.qty}x ${p.label} (${formatPrice(p.amount * p.qty)})`)
        .join(", ");
      lines.push(`• Pre-orden sugerida: ${dishesTxt}`);
    }
    if (r.notes) lines.push(`• Notas: ${r.notes}`);
    return lines.join("\n");
  }

  function renderSavedReservations() {
    const container = qs("#saved-reservations-list");
    const clearBtn = qs("#clear-saved-reservations");
    if (!container) return;
    const list = loadSavedReservations();
    container.innerHTML = "";

    if (clearBtn) {
      clearBtn.classList.toggle("is-hidden", !list.length);
    }

    if (!list.length) {
      const empty = document.createElement("p");
      empty.className = "saved-empty";
      empty.textContent = "Aún no tienes códigos vigentes guardados en este dispositivo.";
      container.appendChild(empty);
      return;
    }

    list.forEach((res) => {
      const item = document.createElement("div");
      item.className = "saved-res-item";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = `${res.code} · ${res.date} (${formatTime12h(res.time)})`;
      const sub = document.createElement("span");
      sub.className = "saved-res-sub";
      sub.textContent = `${res.guests} pers. · ${res.zoneLabel}`;
      info.append(title, sub);

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "saved-res-cancel";
      cancelBtn.textContent = "Quitar";
      cancelBtn.addEventListener("click", () => {
        const updated = loadSavedReservations().filter((r) => r.code !== res.code);
        saveReservations(updated);
        renderSavedReservations();
      });

      item.append(info, cancelBtn);
      container.appendChild(item);
    });
  }

  function initPreorderWidget() {
    const dishSelect = qs("#preorder-dish");
    const addBtn = qs("#preorder-add-btn");
    const chipsWrap = qs("#preorder-chips");
    const totalEl = qs("#preorder-total");
    if (!dishSelect || !addBtn || !chipsWrap || !totalEl) return;

    dishSelect.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Elige un plato o ronda para pre-ordenar...";
    dishSelect.appendChild(placeholder);

    const catalogOptions = [];
    DATA.menuItems.forEach((item) => {
      if (!Array.isArray(item.prices) || !item.prices.length) return;
      item.prices.forEach((p) => {
        const key = `${item.id}::${p.label}`;
        const label =
          item.prices.length > 1 ? `${item.name} (${p.label})` : item.name;
        catalogOptions.push({ key, label, amount: p.amount });
        const opt = document.createElement("option");
        opt.value = key;
        opt.textContent = `${label} — ${formatPrice(p.amount)}`;
        dishSelect.appendChild(opt);
      });
    });

    function renderPreorder() {
      chipsWrap.innerHTML = "";
      if (!state.preorderItems.length) {
        totalEl.classList.add("is-hidden");
        totalEl.textContent = "";
        return;
      }

      let subtotal = 0;
      state.preorderItems.forEach((entry) => {
        subtotal += entry.amount * entry.qty;
        const chip = document.createElement("span");
        chip.className = "preorder-chip";
        chip.appendChild(
          document.createTextNode(
            `${entry.qty}× ${entry.label} (${formatPrice(entry.amount * entry.qty)})`
          )
        );
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "preorder-chip-remove";
        rm.setAttribute("aria-label", `Quitar ${entry.label}`);
        rm.textContent = "×";
        rm.addEventListener("click", () => {
          state.preorderItems = state.preorderItems.filter((x) => x.key !== entry.key);
          renderPreorder();
        });
        chip.appendChild(rm);
        chipsWrap.appendChild(chip);
      });

      totalEl.textContent = `Subtotal referencial de pre-orden: ${formatPrice(subtotal)}`;
      totalEl.classList.remove("is-hidden");
    }

    addBtn.addEventListener("click", () => {
      const selectedKey = dishSelect.value;
      if (!selectedKey) return;
      const found = catalogOptions.find((o) => o.key === selectedKey);
      if (!found) return;
      const existing = state.preorderItems.find((x) => x.key === found.key);
      if (existing) {
        existing.qty += 1;
      } else {
        state.preorderItems.push({ ...found, qty: 1 });
      }
      dishSelect.value = "";
      renderPreorder();
    });

    return renderPreorder;
  }

  function initReservations() {
    const form = qs("#reservation-form");
    const dateInput = qs("#res-date");
    const timeHidden = qs("#res-time");
    const slotsContainer = qs("#time-slots-container");
    const specialBanner = qs("#special-date-banner");
    const zoneSelect = qs("#res-zone");
    const errorEl = qs("#res-error");
    const confBox = qs("#reservation-confirmation");
    const confCodeEl = qs("#conf-code");
    const confSummaryEl = qs("#conf-summary");
    const confWaBtn = qs("#conf-whatsapp-btn");
    const confWaHint = qs("#conf-wa-hint");
    const clearHistoryBtn = qs("#clear-saved-reservations");

    const today = getTodayISO();
    dateInput.min = today;
    dateInput.value = today;

    zoneSelect.innerHTML = "";
    DATA.zones.forEach((z) => {
      const opt = document.createElement("option");
      opt.value = z.id;
      opt.textContent = z.name;
      zoneSelect.appendChild(opt);
    });

    const renderPreorder = initPreorderWidget();

    if (clearHistoryBtn) {
      clearHistoryBtn.addEventListener("click", () => {
        saveReservations([]);
        renderSavedReservations();
      });
    }

    function isSlotDisabled(selectedDate, hhmm, daySchedule) {
      if (daySchedule && daySchedule.closed) return true;
      if (daySchedule) {
        const slotM = timeToMinutes(hhmm);
        const openM = timeToMinutes(daySchedule.open);
        const closeM = timeToMinutes(daySchedule.close);
        if (slotM < openM || slotM >= closeM) return true;
      }
      if (selectedDate !== getTodayISO()) return false;
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes() + 15;
      return timeToMinutes(hhmm) <= nowMins;
    }

    function renderSlots() {
      slotsContainer.innerHTML = "";
      const selectedDate = dateInput.value || today;
      const daySchedule = getScheduleForDate(selectedDate);

      if (specialBanner) {
        if (daySchedule && daySchedule.isSpecial) {
          specialBanner.textContent = daySchedule.closed
            ? `Aviso: El ${selectedDate} permaneceremos cerrados (${daySchedule.label || "Fecha especial"}).`
            : `Horario especial para esta fecha: ${daySchedule.label}`;
          specialBanner.classList.remove("is-hidden");
        } else {
          specialBanner.classList.add("is-hidden");
          specialBanner.textContent = "";
        }
      }

      const groups = [
        { title: "Mañana", slots: DATA.timeSlots.manana },
        { title: "Almuerzo Campestre", slots: DATA.timeSlots.almuerzo },
        { title: "Tarde", slots: DATA.timeSlots.tarde },
      ];

      let firstEnabled = "";
      let currentStillValid = false;

      groups.forEach((group) => {
        group.slots.forEach((slot) => {
          const disabled = isSlotDisabled(selectedDate, slot.time, daySchedule);
          if (!disabled && !firstEnabled) firstEnabled = slot.time;
          if (!disabled && state.selectedTime === slot.time) currentStillValid = true;
        });
      });

      if (!currentStillValid) {
        state.selectedTime = firstEnabled;
        timeHidden.value = firstEnabled;
      }

      groups.forEach((group) => {
        const wrap = document.createElement("div");
        const label = document.createElement("div");
        label.className = "slot-group-title";
        label.textContent = group.title;

        const grid = document.createElement("div");
        grid.className = "slot-grid";

        group.slots.forEach((slot) => {
          const disabled = isSlotDisabled(selectedDate, slot.time, daySchedule);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `slot-btn${slot.status === "limited" ? " is-limited" : ""}`;
          btn.textContent = formatTime12h(slot.time);
          btn.dataset.time = slot.time;
          btn.disabled = disabled;
          btn.setAttribute("role", "radio");

          const isSelected = !disabled && state.selectedTime === slot.time;
          if (isSelected) {
            btn.classList.add("is-selected");
          }
          btn.setAttribute("aria-checked", String(isSelected));

          btn.addEventListener("click", () => {
            if (disabled) return;
            state.selectedTime = slot.time;
            timeHidden.value = slot.time;
            qsa(".slot-btn", slotsContainer).forEach((b) => {
              const active = b.dataset.time === slot.time;
              b.classList.toggle("is-selected", active);
              b.setAttribute("aria-checked", String(active));
            });
          });

          grid.appendChild(btn);
        });

        wrap.append(label, grid);
        slotsContainer.appendChild(wrap);
      });
    }

    dateInput.addEventListener("change", renderSlots);
    renderSlots();
    renderSavedReservations();

    function clearFieldErrors() {
      qsa("[aria-invalid='true']", form).forEach((el) => {
        el.removeAttribute("aria-invalid");
        el.removeAttribute("aria-describedby");
      });
      errorEl.textContent = "";
      errorEl.classList.remove("is-visible");
    }

    function showError(msg, fieldEl) {
      errorEl.textContent = msg;
      errorEl.classList.add("is-visible");
      if (fieldEl) {
        fieldEl.setAttribute("aria-invalid", "true");
        fieldEl.setAttribute("aria-describedby", "res-error");
        fieldEl.focus();
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearFieldErrors();

      if (qs("#res-website").value.trim() !== "") return;

      const nowMs = Date.now();
      if (nowMs - state.lastReservationSubmitAt < SUBMIT_COOLDOWN_MS) {
        showError("Espera unos segundos antes de enviar otra reserva.");
        return;
      }

      const dateVal = dateInput.value;
      const daySchedule = getScheduleForDate(dateVal);
      const timeVal = timeHidden.value;
      const guestsVal = qs("#res-guests").value;
      const zoneId = zoneSelect.value;
      const zoneObj = DATA.zones.find((z) => z.id === zoneId);
      const occasionVal = qs("#res-occasion").value;
      const nameInput = qs("#res-name");
      const phoneInput = qs("#res-phone");
      const emailInput = qs("#res-email");
      const consentInput = qs("#res-consent");

      const nameVal = nameInput.value.trim();
      const phoneVal = phoneInput.value.trim();
      const emailVal = emailInput.value.trim();
      const notesVal = qs("#res-notes").value.trim();

      if (!dateVal || dateVal < getTodayISO()) {
        showError("Selecciona una fecha válida desde hoy en adelante.", dateInput);
        return;
      }
      if (daySchedule && daySchedule.closed) {
        showError("El restaurante permanecerá cerrado en la fecha seleccionada.", dateInput);
        return;
      }
      if (!timeVal || isSlotDisabled(dateVal, timeVal, daySchedule)) {
        showError("No hay turnos disponibles para esa fecha u hora; elige otro horario o fecha.", dateInput);
        return;
      }
      if (nameVal.length < 2) {
        showError("Ingresa tu nombre completo para registrar la mesa.", nameInput);
        return;
      }
      if (!isValidPeruvianPhone(phoneVal)) {
        showError("Ingresa un celular peruano válido de 9 dígitos (ej. 999 000 000).", phoneInput);
        return;
      }
      if (emailVal && !isValidEmail(emailVal)) {
        showError("Si ingresas correo, verifica que tenga un formato válido.", emailInput);
        return;
      }
      if (!consentInput.checked) {
        showError("Debes aceptar el uso de tus datos para enviar la reserva por WhatsApp.", consentInput);
        return;
      }

      state.lastReservationSubmitAt = nowMs;

      const existing = loadSavedReservations();
      const code = generateReservationCode(existing);
      const zoneLabel = zoneObj ? zoneObj.name : zoneId;

      const fullReservation = {
        code,
        date: dateVal,
        time: timeVal,
        guests: guestsVal,
        zoneId,
        zoneLabel,
        occasion: occasionVal,
        name: nameVal,
        phone: phoneVal,
        email: emailVal,
        notes: notesVal,
        preorder: state.preorderItems.map((p) => ({ ...p })),
        createdAt: new Date().toISOString(),
      };

      // Minimización PII en localStorage: NO guardamos nombre, teléfono, correo ni notas
      const localMinimalRecord = {
        code,
        date: dateVal,
        time: timeVal,
        guests: guestsVal,
        zoneLabel,
        createdAt: fullReservation.createdAt,
      };
      existing.unshift(localMinimalRecord);
      saveReservations(existing);
      renderSavedReservations();
      state.lastConfirmedReservation = fullReservation;

      const waUrl = buildWhatsAppUrl(formatReservationWhatsAppMsg(fullReservation));
      confWaBtn.setAttribute("href", waUrl);

      confCodeEl.textContent = fullReservation.code;
      confSummaryEl.innerHTML = "";
      const summaryLines = [
        ["Titular", fullReservation.name],
        ["Teléfono", fullReservation.phone],
        ["Fecha", formatDisplayDate(fullReservation.date)],
        ["Hora", formatTime12h(fullReservation.time)],
        ["Personas", `${fullReservation.guests} comensales`],
        ["Ambiente", fullReservation.zoneLabel],
        ["Ocasión", fullReservation.occasion],
      ];
      if (fullReservation.preorder.length) {
        summaryLines.push([
          "Pre-orden",
          fullReservation.preorder
            .map((p) => `${p.qty}× ${p.label}`)
            .join(", "),
        ]);
      }
      if (fullReservation.notes) {
        summaryLines.push(["Notas", fullReservation.notes]);
      }

      summaryLines.forEach(([k, v]) => {
        const p = document.createElement("p");
        const b = document.createElement("strong");
        b.textContent = `${k}: `;
        p.append(b, document.createTextNode(v));
        confSummaryEl.appendChild(p);
      });

      form.classList.add("is-hidden");
      confBox.classList.add("is-visible");

      const opened = openExternalSafe(waUrl);
      confWaHint.textContent = opened
        ? "Abrimos WhatsApp con tu mensaje listo. Solo presiona 'Enviar' en tu chat."
        : "Tu navegador bloqueó la ventana emergente. Pulsa 'Enviar ahora por WhatsApp' para completar el envío.";
    });

    qs("#conf-ics-btn").addEventListener("click", () => {
      const r = state.lastConfirmedReservation;
      if (!r) return;
      const [y, m, d] = r.date.split("-").map(Number);
      const [hh, mm] = r.time.split(":").map(Number);
      const startObj = new Date(y, m - 1, d, hh, mm, 0);
      const endObj = new Date(startObj.getTime() + 2 * 60 * 60 * 1000);

      const icsContent = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Punto Criollo//Reservas//ES",
        "BEGIN:VEVENT",
        `UID:${escapeICS(r.code)}@puntocriollo.pe`,
        `DTSTART;TZID=America/Lima:${formatICSLocalDateTime(startObj)}`,
        `DTEND;TZID=America/Lima:${formatICSLocalDateTime(endObj)}`,
        `SUMMARY:${escapeICS(`Reserva Punto Criollo (${r.code}) - ${r.guests} personas`)}`,
        `LOCATION:${escapeICS(`${DATA.location.addressLine1}, ${DATA.location.reference}`)}`,
        `DESCRIPTION:${escapeICS(`Ambiente: ${r.zoneLabel}. Código: ${r.code}. WhatsApp: ${DATA.brand.phoneDisplay}`)}`,
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\r\n");

      const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reserva-${r.code}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    qs("#conf-new-btn").addEventListener("click", () => {
      confBox.classList.remove("is-visible");
      form.reset();
      const freshToday = getTodayISO();
      dateInput.min = freshToday;
      dateInput.value = freshToday;
      state.selectedTime = "";
      state.lastConfirmedReservation = null;
      state.preorderItems = [];
      if (typeof renderPreorder === "function") renderPreorder();
      renderSlots();
      form.classList.remove("is-hidden");
    });
  }

  /* ------------------------------------------------------------------------
     FAQ & Formulario de Contacto (WhatsApp + Correo + Validación Accesible)
     ------------------------------------------------------------------------ */
  function initFaqAndContact() {
    const faqList = qs("#faq-list");
    if (faqList) {
      faqList.innerHTML = "";
      DATA.faqs.forEach((item, index) => {
        const wrapper = document.createElement("div");
        wrapper.className = `faq-item${index === 0 ? " is-open" : ""}`;

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "faq-trigger";
        trigger.setAttribute("aria-expanded", String(index === 0));

        const qText = document.createElement("span");
        qText.textContent = item.q;
        const icon = document.createElement("span");
        icon.className = "faq-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "+";

        trigger.append(qText, icon);

        const answer = document.createElement("div");
        answer.className = "faq-answer";
        answer.textContent = item.a;

        trigger.addEventListener("click", () => {
          const isOpen = wrapper.classList.toggle("is-open");
          trigger.setAttribute("aria-expanded", String(isOpen));
        });

        wrapper.append(trigger, answer);
        faqList.appendChild(wrapper);
      });
    }

    const contactForm = qs("#contact-form");
    const feedback = qs("#contact-feedback");
    if (contactForm && feedback) {
      contactForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (qs("#contact-website").value.trim() !== "") return;

        qsa("[aria-invalid='true']", contactForm).forEach((el) => {
          el.removeAttribute("aria-invalid");
          el.removeAttribute("aria-describedby");
        });

        const nameEl = qs("#contact-name");
        const contactEl = qs("#contact-email");
        const topicEl = qs("#contact-topic");
        const msgEl = qs("#contact-msg");
        const consentEl = qs("#contact-consent");

        const name = nameEl.value.trim();
        const contact = contactEl.value.trim();
        const topic = topicEl.value;
        const msg = msgEl.value.trim();

        feedback.classList.remove("is-error", "is-visible");

        function failContact(message, el) {
          feedback.classList.add("is-visible", "is-error");
          feedback.textContent = message;
          if (el) {
            el.setAttribute("aria-invalid", "true");
            el.setAttribute("aria-describedby", "contact-feedback");
            el.focus();
          }
        }

        if (name.length < 2) {
          failContact("Ingresa tu nombre completo.", nameEl);
          return;
        }
        if (!isValidEmail(contact) && !isValidPeruvianPhone(contact)) {
          failContact("Ingresa un número celular o correo válido para responderte.", contactEl);
          return;
        }
        if (msg.length < 5) {
          failContact("Cuéntanos brevemente tu consulta (mínimo 5 caracteres).", msgEl);
          return;
        }
        if (!consentEl.checked) {
          failContact("Marca la casilla de autorización para enviar tu consulta.", consentEl);
          return;
        }

        const waMsg = [
          `Hola *${DATA.brand.name}*, tengo una consulta (${topic}):`,
          `• Nombre: ${name}`,
          `• Contacto: ${contact}`,
          `• Mensaje: ${msg}`,
        ].join("\n");

        const waUrl = buildWhatsAppUrl(waMsg);
        openExternalSafe(waUrl);

        feedback.innerHTML = "";
        feedback.classList.add("is-visible");
        feedback.appendChild(
          document.createTextNode(
            `¡Listo, ${name}! Preparamos tu consulta por WhatsApp. También puedes enviarla por `
          )
        );
        const waLink = document.createElement("a");
        waLink.href = waUrl;
        waLink.target = "_blank";
        waLink.rel = "noopener noreferrer";
        waLink.className = "link-inline";
        waLink.textContent = "este enlace de WhatsApp";

        const mailLink = document.createElement("a");
        mailLink.href = `mailto:${DATA.brand.email}?subject=${encodeURIComponent(
          `Consulta Web: ${topic}`
        )}&body=${encodeURIComponent(waMsg)}`;
        mailLink.className = "link-inline";
        mailLink.textContent = "correo electrónico";

        feedback.append(waLink, document.createTextNode(" o por "), mailLink, document.createTextNode("."));
        contactForm.reset();
      });
    }
  }

  /* ------------------------------------------------------------------------
     Modales Legales e Informativos (Focus Trap + Constancia Descargable)
     ------------------------------------------------------------------------ */
  function initInfoModals() {
    const modal = qs("#info-modal");
    const titleEl = qs("#info-modal-title");
    const bodyEl = qs("#info-modal-body");
    const closeBtn = qs("#info-modal-close");

    if (!modal || !titleEl || !bodyEl || !closeBtn) return;

    function closeModal() {
      if (!modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      document.body.classList.remove("no-scroll");
      setBackgroundInert(false);
      if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
        state.lastFocusedElement.focus();
      }
    }

    function openModal(type, triggerEl) {
      state.lastFocusedElement = triggerEl;
      bodyEl.innerHTML = "";

      if (type === "privacidad") {
        titleEl.textContent = "Política de Privacidad (Ley N.º 29733)";
        const p1 = document.createElement("p");
        p1.textContent = `En ${
          (DATA.legal && DATA.legal.businessName) || DATA.brand.name
        } respetamos tus datos personales conforme a la Ley N.º 29733 (Ley de Protección de Datos Personales del Perú).`;
        const p2 = document.createElement("p");
        p2.textContent =
          "La información ingresada en los formularios (nombre, teléfono, correo opcional y comentarios) se utiliza exclusivamente para coordinar tu reserva o consulta directamente por WhatsApp o correo electrónico. En tu navegador solo conservamos el código, fecha, hora y zona de reserva por 7 días.";
        const p3 = document.createElement("p");
        p3.textContent = `Para ejercer tus derechos ARCO (acceso, rectificación, cancelación u oposición), escríbenos a ${DATA.brand.email} o al WhatsApp ${DATA.brand.phoneDisplay}.`;
        bodyEl.append(p1, p2, p3);
      } else if (type === "alergenos") {
        titleEl.textContent = "Información de Alérgenos";
        const p1 = document.createElement("p");
        p1.textContent =
          "Nuestra cocina prepara platos marinos (pescados y mariscos), platos criollos con ajíes naturales, lácteos, huevo, soya y derivados de trigo/gluten.";
        const p2 = document.createElement("p");
        p2.textContent =
          "Aunque varios platos no contienen alérgenos mayores añadidos, se elaboran en una cocina compartida donde puede existir trazabilidad cruzada. Por favor informa al mozo o indícalo en tu reserva por WhatsApp antes de ordenar.";
        bodyEl.append(p1, p2);
      } else if (type === "reclamaciones") {
        titleEl.textContent = "Libro de Reclamaciones Virtual";
        const businessHeader = document.createElement("p");
        const bizName = (DATA.legal && DATA.legal.businessName) || "Punto Criollo Restaurante Campestre";
        const rucTxt = DATA.legal && DATA.legal.ruc ? ` · RUC: ${DATA.legal.ruc}` : "";
        businessHeader.textContent = `${bizName}${rucTxt} · ${DATA.location.addressLine1}`;

        const intro = document.createElement("p");
        intro.textContent =
          "Conforme al Código de Protección y Defensa del Consumidor (INDECOPI), puedes registrar un reclamo o queja sobre nuestro servicio y descargar tu constancia inmediata.";

        const form = document.createElement("form");
        form.className = "form-grid mt-1";

        const fields = [
          { id: "lr-name", label: "Nombre completo", type: "text", req: true },
          { id: "lr-dni", label: "DNI / CE", type: "text", req: true },
          { id: "lr-contact", label: "Teléfono o correo", type: "text", req: true },
          {
            id: "lr-type",
            label: "Tipo",
            type: "select",
            options: ["Reclamo (sobre el producto o servicio)", "Queja (malestar en la atención)"],
          },
        ];

        fields.forEach((f) => {
          const wrap = document.createElement("div");
          wrap.className = "form-field";
          const lbl = document.createElement("label");
          lbl.setAttribute("for", f.id);
          lbl.textContent = f.label;
          wrap.appendChild(lbl);

          if (f.type === "select") {
            const sel = document.createElement("select");
            sel.id = f.id;
            f.options.forEach((o) => {
              const opt = document.createElement("option");
              opt.value = o;
              opt.textContent = o;
              sel.appendChild(opt);
            });
            wrap.appendChild(sel);
          } else {
            const inp = document.createElement("input");
            inp.id = f.id;
            inp.type = f.type;
            if (f.req) inp.required = true;
            wrap.appendChild(inp);
          }
          form.appendChild(wrap);
        });

        const detailWrap = document.createElement("div");
        detailWrap.className = "form-field form-field--full";
        const detailLbl = document.createElement("label");
        detailLbl.setAttribute("for", "lr-detail");
        detailLbl.textContent = "Detalle del reclamo o queja y pedido del consumidor";
        const detailArea = document.createElement("textarea");
        detailArea.id = "lr-detail";
        detailArea.rows = 3;
        detailArea.required = true;
        detailWrap.append(detailLbl, detailArea);
        form.appendChild(detailWrap);

        const btnWrap = document.createElement("div");
        btnWrap.className = "form-field--full";
        const submitBtn = document.createElement("button");
        submitBtn.type = "submit";
        submitBtn.className = "btn btn--primary btn--full";
        submitBtn.textContent = "Generar Constancia y Enviar";
        btnWrap.appendChild(submitBtn);
        form.appendChild(btnWrap);

        const status = document.createElement("div");
        status.className = "form-feedback form-field--full";
        form.appendChild(status);

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const name = qs("#lr-name", form).value.trim();
          const dni = qs("#lr-dni", form).value.trim();
          const contact = qs("#lr-contact", form).value.trim();
          const kind = qs("#lr-type", form).value;
          const detail = qs("#lr-detail", form).value.trim();
          if (!name || !dni || !contact || !detail) {
            status.classList.add("is-visible", "is-error");
            status.textContent = "Completa todos los campos obligatorios para generar tu hoja.";
            return;
          }
          const code = `LR-${Date.now().toString().slice(-5)}`;
          const nowIso = new Date().toLocaleString("es-PE");
          const body = [
            `HOJA DE RECLAMACIÓN VIRTUAL: ${code}`,
            `Fecha y hora: ${nowIso}`,
            `Proveedor: ${bizName}${rucTxt}`,
            `Dirección: ${DATA.location.addressLine1} (${DATA.location.reference})`,
            `Consumidor: ${name} | Doc: ${dni}`,
            `Contacto: ${contact}`,
            `Tipo: ${kind}`,
            `Detalle: ${detail}`,
          ].join("\n");

          if (DATA.legal && DATA.legal.claimsEndpoint) {
            try {
              await fetch(DATA.legal.claimsEndpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code, date: nowIso, name, dni, contact, kind, detail }),
              });
            } catch {
              // Continúa con correo + constancia descargable
            }
          }

          window.location.href = `mailto:${DATA.brand.email}?subject=${encodeURIComponent(
            `Libro de Reclamaciones ${code}`
          )}&body=${encodeURIComponent(body)}`;

          status.innerHTML = "";
          status.classList.remove("is-error");
          status.classList.add("is-visible");
          status.appendChild(
            document.createTextNode(
              `Constancia ${code} generada (${nowIso}). Se abrió tu correo para enviarla a ${DATA.brand.email}. `
            )
          );

          const dlBtn = document.createElement("button");
          dlBtn.type = "button";
          dlBtn.className = "link-inline";
          dlBtn.textContent = "Descargar copia (.txt)";
          dlBtn.addEventListener("click", () => {
            const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `constancia-${code}.txt`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
          });
          status.appendChild(dlBtn);
        });

        bodyEl.append(businessHeader, intro, form);
      }

      modal.classList.add("is-open");
      document.body.classList.add("no-scroll");
      setBackgroundInert(true);
      closeBtn.focus();
    }

    qsa("[data-open-modal]").forEach((btn) => {
      btn.addEventListener("click", () => openModal(btn.dataset.openModal, btn));
    });

    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (!modal.classList.contains("is-open")) return;
      if (e.key === "Escape") closeModal();
      else handleFocusTrap(e, modal);
    });
  }

  /* ------------------------------------------------------------------------
     Service Worker (PWA Offline)
     ------------------------------------------------------------------------ */
  function registerServiceWorker() {
    if (
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Silencioso si el navegador bloquea SW en modo incógnito
      });
    }
  }

  /* ------------------------------------------------------------------------
     Inicialización General
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    const yearEl = qs("#footer-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    hydrateBrandAndLocation();
    initScheduleAndStatus();
    initNavigation();
    initMenu();
    initSpacesReviewsAndGallery();
    initReservations();
    initFaqAndContact();
    initInfoModals();
    registerServiceWorker();
  });
})();
