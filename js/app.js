/**
 * Punto Criollo — Restaurante Campestre
 * Lógica interactiva, validación segura, accesibilidad WAI-ARIA y envío por WhatsApp.
 */
(function () {
  "use strict";

  const DATA = window.RESTAURANT_DATA;
  const STORAGE_KEY = "punto_criollo_reservations_v1";
  const RETENTION_DAYS = 7;

  const state = {
    activeCategory: "all",
    activeFilter: "all",
    searchQuery: "",
    selectedTime: "",
    lastConfirmedReservation: null,
    activeGalleryIndex: -1,
    lastFocusedElement: null,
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
    if (Number.isInteger(num)) {
      return `S/ ${num}`;
    }
    return `S/ ${num.toFixed(2)}`;
  }

  function timeToMinutes(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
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

  function getDigitsCount(value) {
    return value.replace(/\D/g, "").length;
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
    qsa("[data-location='googleMapsEmbedUrl']").forEach((el) => {
      if (DATA.location.googleMapsEmbedUrl) {
        el.setAttribute("src", DATA.location.googleMapsEmbedUrl);
      }
    });
    qsa("[data-location='wazeUrl']").forEach((el) => {
      el.setAttribute("href", DATA.location.wazeUrl);
    });
  }

  /* ------------------------------------------------------------------------
     Estado Abierto / Cerrado y Horarios
     ------------------------------------------------------------------------ */
  function findNextOpenDay(fromDayIdx) {
    for (let offset = 1; offset <= 7; offset += 1) {
      const idx = (fromDayIdx + offset) % 7;
      const item = DATA.schedule.find((s) => s.dayIndex === idx);
      if (item && !item.closed) {
        return offset === 1 ? `mañana ${item.open}` : `${item.day} ${item.open}`;
      }
    }
    return "";
  }

  function updateScheduleStatus() {
    const now = new Date();
    const todayIdx = now.getDay();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    const todaySchedule = DATA.schedule.find((item) => item.dayIndex === todayIdx);
    const statusPill = qs("#header-status-pill");
    const statusText = qs("#header-status-text");
    const heroHours = qs("#hero-today-hours");

    if (todaySchedule && statusPill && statusText) {
      if (heroHours) {
        heroHours.textContent = todaySchedule.closed
          ? "Cerrado hoy"
          : `${todaySchedule.label} (Lunes a Domingo)`;
      }

      const openMins = timeToMinutes(todaySchedule.open);
      let closeMins = timeToMinutes(todaySchedule.close);
      if (closeMins <= openMins) closeMins += 24 * 60;

      const isOpen =
        !todaySchedule.closed && currentMins >= openMins && currentMins < closeMins;

      if (isOpen) {
        statusPill.classList.remove("is-closed");
        statusText.textContent = `Abierto ahora · Hasta ${todaySchedule.close}`;
      } else {
        statusPill.classList.add("is-closed");
        if (!todaySchedule.closed && currentMins < openMins) {
          statusText.textContent = `Cerrado ahora · Abre hoy ${todaySchedule.open}`;
        } else {
          const nextOpen = findNextOpenDay(todayIdx);
          statusText.textContent = nextOpen
            ? `Cerrado ahora · Abre ${nextOpen}`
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
     Navegación Sticky, Drawer Móvil y Scroll Spy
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
      if (restoreFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener("click", () => {
      const isOpen = drawer.classList.toggle("is-open");
      drawer.setAttribute("aria-hidden", String(!isOpen));
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      document.body.classList.toggle("no-scroll", isOpen);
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
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        closeDrawer(true);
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
     La Carta / Menú Interactivo
     ------------------------------------------------------------------------ */
  function initMenu() {
    const tabsContainer = qs("#menu-tabs");
    const filterButtons = qsa("#diet-filters .chip-btn");
    const searchInput = qs("#menu-search");
    const printBtn = qs("#print-menu-btn");

    const categories = [{ id: "all", label: "Toda la Carta" }, ...DATA.menuCategories];
    tabsContainer.innerHTML = "";

    function selectCategory(categoryId) {
      state.activeCategory = categoryId;
      qsa(".tab-btn", tabsContainer).forEach((b) => {
        const active = b.dataset.category === categoryId;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
        b.tabIndex = active ? 0 : -1;
      });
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
        filterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        renderMenuGrid();
      });
    });

    searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      renderMenuGrid();
    });

    printBtn.addEventListener("click", () => {
      state.activeFilter = "all";
      state.searchQuery = "";
      searchInput.value = "";
      filterButtons.forEach((b) =>
        b.classList.toggle("is-active", b.dataset.filter === "all")
      );
      selectCategory("all");
      window.print();
    });

    renderMenuGrid();
  }

  function renderMenuGrid() {
    const grid = qs("#menu-grid");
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

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "menu-empty";
      empty.textContent =
        "No encontramos platos que coincidan con tu búsqueda. Prueba limpiar los filtros.";
      grid.appendChild(empty);
      return;
    }

    const tagLabels = {
      chef: { text: "Recomendado", cls: "tag--chef" },
      compartir: { text: "Para Compartir", cls: "tag--share" },
    };

    filtered.forEach((item) => {
      const card = document.createElement("article");
      card.className = "dish-card";

      if (item.image) {
        const picture = document.createElement("picture");
        if (item.imageWebp) {
          const source = document.createElement("source");
          source.srcset = item.imageWebp;
          source.type = "image/webp";
          picture.appendChild(source);
        }
        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.name;
        img.width = 108;
        img.height = 108;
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

      const allergens = document.createElement("span");
      allergens.className = "dish-allergens";
      allergens.textContent =
        item.allergens && item.allergens !== "Libre de alérgenos mayores"
          ? `Nota: ${item.allergens}`
          : "Sin alérgenos mayores añadidos";

      meta.append(tagsWrap, allergens);
      body.appendChild(meta);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     Espacios, Galería (Lightbox accesible) y Opiniones
     ------------------------------------------------------------------------ */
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

    const reviewsGrid = qs("#reviews-grid");
    if (reviewsGrid) {
      reviewsGrid.innerHTML = "";
      if (Array.isArray(DATA.reviews) && DATA.reviews.length > 0) {
        DATA.reviews.forEach((rev) => {
          const card = document.createElement("article");
          card.className = "review-card";

          const top = document.createElement("div");
          const stars = document.createElement("div");
          stars.className = "stars";
          stars.setAttribute("aria-label", `${rev.rating} de 5 estrellas`);
          const starsVisual = document.createElement("span");
          starsVisual.setAttribute("aria-hidden", "true");
          starsVisual.textContent = "★".repeat(rev.rating);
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
          "Para mostrarte siempre comentarios 100% auténticos y actualizados de nuestros clientes, puedes leer las reseñas, puntuaciones y fotos reales directamente en nuestra ficha oficial de Google Maps.";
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

    // Lightbox accesible con navegación Anterior/Siguiente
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
      lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox.classList.contains("is-open")) return;
      lightbox.classList.remove("is-open");
      lbImg.removeAttribute("src");
      document.body.classList.remove("no-scroll");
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
    });
  }

  /* ------------------------------------------------------------------------
     Sistema de Reservas Online (WhatsApp Directo)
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
      `• Hora: ${r.time} h`,
      `• Personas: ${r.guests}`,
      `• Ambiente: ${r.zoneLabel}`,
      `• Ocasión: ${r.occasion}`,
    ];
    if (r.notes) lines.push(`• Notas: ${r.notes}`);
    return lines.join("\n");
  }

  function renderSavedReservations() {
    const container = qs("#saved-reservations-list");
    if (!container) return;
    const list = loadSavedReservations();
    container.innerHTML = "";

    if (!list.length) {
      const empty = document.createElement("p");
      empty.className = "saved-empty";
      empty.textContent = "Aún no tienes reservas vigentes guardadas en este dispositivo.";
      container.appendChild(empty);
      return;
    }

    list.forEach((res) => {
      const item = document.createElement("div");
      item.className = "saved-res-item";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = `${res.code} · ${res.date} (${res.time} h)`;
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

  function initReservations() {
    const form = qs("#reservation-form");
    const dateInput = qs("#res-date");
    const timeHidden = qs("#res-time");
    const slotsContainer = qs("#time-slots-container");
    const zoneSelect = qs("#res-zone");
    const errorEl = qs("#res-error");
    const confBox = qs("#reservation-confirmation");
    const confCodeEl = qs("#conf-code");
    const confSummaryEl = qs("#conf-summary");
    const confWaBtn = qs("#conf-whatsapp-btn");
    const confWaHint = qs("#conf-wa-hint");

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

    function isSlotDisabled(selectedDate, hhmm) {
      if (selectedDate !== getTodayISO()) return false;
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes() + 15;
      return timeToMinutes(hhmm) <= nowMins;
    }

    function renderSlots() {
      slotsContainer.innerHTML = "";
      const selectedDate = dateInput.value || today;

      const groups = [
        { title: "Mañana", slots: DATA.timeSlots.manana },
        { title: "Almuerzo Campestre", slots: DATA.timeSlots.almuerzo },
        { title: "Tarde", slots: DATA.timeSlots.tarde },
      ];

      let firstEnabled = "";
      let currentStillValid = false;

      groups.forEach((group) => {
        group.slots.forEach((slot) => {
          const disabled = isSlotDisabled(selectedDate, slot.time);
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
          const disabled = isSlotDisabled(selectedDate, slot.time);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `slot-btn${slot.status === "limited" ? " is-limited" : ""}`;
          btn.textContent = slot.time;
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

      // Honeypot antispam
      if (qs("#res-website").value.trim() !== "") return;

      const dateVal = dateInput.value;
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
      if (!timeVal || isSlotDisabled(dateVal, timeVal)) {
        showError("No hay turnos disponibles para esa fecha u hora; elige otro horario o fecha.", dateInput);
        return;
      }
      if (nameVal.length < 2) {
        showError("Ingresa tu nombre completo para registrar la mesa.", nameInput);
        return;
      }
      if (getDigitsCount(phoneVal) < 7) {
        showError("Ingresa un teléfono o WhatsApp válido (mínimo 7 dígitos).", phoneInput);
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

      const existing = loadSavedReservations();
      const reservation = {
        code: generateReservationCode(existing),
        date: dateVal,
        time: timeVal,
        guests: guestsVal,
        zoneId,
        zoneLabel: zoneObj ? zoneObj.name : zoneId,
        occasion: occasionVal,
        name: nameVal,
        phone: phoneVal,
        email: emailVal,
        notes: notesVal,
        createdAt: new Date().toISOString(),
      };

      existing.unshift(reservation);
      saveReservations(existing);
      renderSavedReservations();
      state.lastConfirmedReservation = reservation;

      const waUrl = buildWhatsAppUrl(formatReservationWhatsAppMsg(reservation));
      confWaBtn.setAttribute("href", waUrl);

      confCodeEl.textContent = reservation.code;
      confSummaryEl.innerHTML = "";
      const summaryLines = [
        ["Titular", reservation.name],
        ["Teléfono", reservation.phone],
        ["Fecha", formatDisplayDate(reservation.date)],
        ["Hora", `${reservation.time} h`],
        ["Personas", `${reservation.guests} comensales`],
        ["Ambiente", reservation.zoneLabel],
        ["Ocasión", reservation.occasion],
      ];
      if (reservation.notes) {
        summaryLines.push(["Notas", reservation.notes]);
      }

      summaryLines.forEach(([k, v]) => {
        const p = document.createElement("p");
        const b = document.createElement("strong");
        b.textContent = `${k}: `;
        p.append(b, document.createTextNode(v));
        confSummaryEl.appendChild(p);
      });

      form.style.display = "none";
      confBox.classList.add("is-visible");

      // Envío directo a WhatsApp dentro del mismo evento del usuario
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
      renderSlots();
      form.style.display = "block";
    });
  }

  /* ------------------------------------------------------------------------
     Mapa de Ubicación (Google Maps embebido en iframe)
     ------------------------------------------------------------------------ */
  function initMap() {
    // El iframe de Google Maps se hidrata desde DATA.location.googleMapsEmbedUrl.
  }

  /* ------------------------------------------------------------------------
     FAQ & Formulario de Contacto (WhatsApp + Correo)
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

        if (name.length < 2 || (!isValidEmail(contact) && getDigitsCount(contact) < 7) || msg.length < 5) {
          feedback.classList.add("is-visible", "is-error");
          feedback.textContent =
            "Completa tu nombre, un teléfono o correo válido y tu mensaje (mínimo 5 caracteres).";
          return;
        }
        if (!consentEl.checked) {
          feedback.classList.add("is-visible", "is-error");
          feedback.textContent = "Marca la casilla de autorización para enviar tu consulta.";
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
     Modales Legales e Informativos (Privacidad, Alérgenos, Libro de Reclamaciones)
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
        p1.textContent =
          "En Punto Criollo — Restaurante Campestre respetamos tus datos personales conforme a la Ley N.º 29733 (Ley de Protección de Datos Personales del Perú).";
        const p2 = document.createElement("p");
        p2.textContent =
          "La información ingresada en los formularios (nombre, teléfono, correo opcional y comentarios) se utiliza exclusivamente para coordinar tu reserva o consulta directamente por WhatsApp o correo electrónico. No vendemos ni compartimos tus datos con terceros.";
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
        const intro = document.createElement("p");
        intro.textContent =
          "Conforme al Código de Protección y Defensa del Consumidor (INDECOPI), puedes registrar un reclamo o queja sobre nuestro servicio y enviarlo directamente a nuestra administración.";

        const form = document.createElement("form");
        form.className = "form-grid mt-1";

        const fields = [
          { id: "lr-name", label: "Nombre completo", type: "text", req: true },
          { id: "lr-dni", label: "DNI / CE", type: "text", req: true },
          { id: "lr-contact", label: "Teléfono o correo", type: "text", req: true },
          { id: "lr-type", label: "Tipo", type: "select", options: ["Reclamo (sobre el producto o servicio)", "Queja (malestar en la atención)"] },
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
        submitBtn.textContent = "Registrar y Enviar por Correo";
        btnWrap.appendChild(submitBtn);
        form.appendChild(btnWrap);

        const status = document.createElement("p");
        status.className = "form-feedback form-field--full";
        form.appendChild(status);

        form.addEventListener("submit", (e) => {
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
          const body = [
            `Hoja de Reclamación Virtual: ${code}`,
            `Establecimiento: Punto Criollo — Restaurante Campestre (${DATA.location.addressLine1})`,
            `Consumidor: ${name} | Doc: ${dni}`,
            `Contacto: ${contact}`,
            `Tipo: ${kind}`,
            `Detalle: ${detail}`,
          ].join("\n");

          window.location.href = `mailto:${DATA.brand.email}?subject=${encodeURIComponent(
            `Libro de Reclamaciones ${code}`
          )}&body=${encodeURIComponent(body)}`;

          status.classList.remove("is-error");
          status.classList.add("is-visible");
          status.textContent = `Hoja generada con código ${code}. Se abrió tu cliente de correo para enviarla a ${DATA.brand.email}.`;
        });

        bodyEl.append(intro, form);
      }

      modal.classList.add("is-open");
      document.body.classList.add("no-scroll");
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
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      }
    });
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
    initMap();
    initFaqAndContact();
    initInfoModals();
  });
})();
