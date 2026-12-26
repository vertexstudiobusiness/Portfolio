// Keep the visible price cards and the form options as the source of truth.
const $ = (selector) => document.querySelector(selector);
const text = (card, selector) => card.querySelector(selector).textContent.trim();
function packages(selector) {
  return Array.from(document.querySelectorAll(selector), (card) => ({
    title: text(card, "h3"),
    price: text(card, ".up-price,.price"),
    service: card.querySelector("[data-service]").dataset.service,
  }));
}
function initPlanner() {
  const planner = $("#planner");
  const care = $("#care");
  const slider = $("#quantity");
  const upgrade = $("#upgrade");
  const service = $("#f-service");
  const brief = $("#brief");
  const field = brief.querySelector("input");
  const custom = { title: "Custom Project", price: "Request a quote", service: "Custom Project" };
  let plans, stores, maintenance, options, config, chosen, details;

  function loadCatalog() {
    plans = packages(".up-plan");
    stores = packages("#ecommerce-plans .card");
    maintenance = packages(".up-meal");
    const prevIdx = care.selectedIndex;
    const prevCount = options ? options[0].count : 3;
    const prevStoreCount = options ? options[1].count : 25;
    const prevUp0 = options ? options[0].upgrade : false;
    const prevUp1 = options ? options[1].upgrade : false;
    options = [
      { tiers: plans, name: "Page", count: prevCount, limits: [3, 5, 8], extra: "Premium animations", upgrade: prevUp0 },
      { tiers: stores, name: "Product", count: prevStoreCount, limits: [25, 100], extra: "Multi-currency support", upgrade: prevUp1 },
    ];
    care.replaceChildren(new Option("No maintenance plan", ""));
    for (const item of maintenance) care.add(new Option(item.title + " · " + item.price, item.title));
    if (prevIdx >= 0 && prevIdx < care.options.length) care.selectedIndex = prevIdx;
    if (config) config = options[Number($("[name=kind]:checked").value === "store")];
  }

  function update() {
    const store = $("[name=kind]:checked").value === "store";
    const next = options[Number(store)];
    if (config !== next) {
      config = next;
      slider.max = config.limits.at(-1) + 1;
      slider.value = config.count;
      upgrade.checked = !!config.upgrade;
      $(".upgrade span").textContent = config.extra;
      $("#unit").textContent = config.name + "s";
      $("#plan-compare").href = store ? "#ecommerce-plans" : "#up-plans";
    }
    const n = (config.count = slider.valueAsNumber);
    config.upgrade = upgrade.checked;
    const quantity = n + (n === Number(slider.max) ? "+" : "");
    const amount = quantity + " " + config.name.toLowerCase() + (n === 1 ? "" : "s");
    slider.setAttribute("aria-valuetext", amount);
    slider.style.setProperty("--fill", (100 * (n - 1)) / (slider.max - 1) + "%");
    $("#qty").textContent = quantity;
    let tier = config.limits.filter((limit) => n > limit).length;
    if (config.upgrade) tier = Math.max(tier, 2);
    chosen = config.tiers[tier] ?? custom;
    const scope = amount + (config.upgrade ? " · " + config.extra : "");
    const monthly = maintenance[care.selectedIndex - 1];
    $("#recommendation").textContent = chosen.title;
    $("#scope").textContent = scope;
    $("#build-cost").textContent = chosen.price;
    $("#care-cost").textContent = monthly ? "+ " + monthly.price : "";
    details = [
      store ? "Online store" : "Website",
      scope,
      chosen.title + " (" + chosen.price + ")",
      care.value && care.value + " (" + monthly.price + ")",
    ]
      .filter(Boolean)
      .join(" · ");
    const stack = $(".sheets");
    stack.style.setProperty("--space", 12 + 7 * tier + "px");
    const image = stack.querySelector("img");
    const src = ["compact/loop.webp", "compact/amber-orbit.webp", "compact/silver-knot.webp", "wave.webp"][
      tier
    ];
    if (image.getAttribute("src") !== src) image.src = src;
    stack.dataset.tier = tier;
  }

  function renderPriceIndexes() {
    document.querySelectorAll(".price-index").forEach((el) => el.remove());
    for (const grid of document.querySelectorAll(".up-plan-grid, #ecommerce-plans .grid")) {
      const links = document.createElement("nav");
      links.className = "price-index";
      links.setAttribute(
        "aria-label",
        grid.closest("#up-plans") ? "Website plans at a glance" : "Store plans at a glance",
      );
      for (const card of grid.children) {
        const jump = document.createElement("a");
        jump.href = "#" + card.id;
        const name = document.createElement("strong");
        name.textContent = text(card, "h3");
        const capacity = document.createElement("span");
        capacity.textContent = text(card, "li");
        jump.append(name, capacity, text(card, ".up-price,.price"));
        links.append(jump);
      }
      grid.before(links);
    }
  }

  function attachDetails(summary, editLink) {
    brief.querySelector("p").textContent = summary;
    brief.querySelector("a").href = editLink;
    field.value = "Project plan — " + summary;
    brief.hidden = field.disabled = false;
  }
  const appOptions = $("#app-services fieldset");
  const isAppService = () =>
    service.value === "App Development" ||
    service.value.startsWith("App Development — ") ||
    /^(MVP|Growth|Enterprise) App \(/.test(service.value);
  function includeAppServices() {
    const selected = Array.from(appOptions.querySelectorAll(":checked"), (input) => input.value);
    if (selected.length) attachDetails(selected.join(" · "), "#app-services");
    else clearDetails();
  }
  function clearAppOptions() {
    for (const input of appOptions.querySelectorAll("input")) input.checked = false;
  }
  // Release the previous choices before the visitor starts planning another app.
  service.form.addEventListener("enquirysent", clearAppOptions);
  function clearDetails() {
    brief.hidden = field.disabled = true;
    field.value = "";
  }
  service.addEventListener("input", () => {
    if (isAppService()) includeAppServices();
    else clearDetails();
  });
  appOptions.addEventListener("change", () => {
    if (isAppService()) includeAppServices();
  });
  service.form.addEventListener("reset", clearDetails);
  brief.querySelector("button").onclick = () => {
    if (isAppService()) clearAppOptions();
    clearDetails();
    service.focus();
  };
  $("#apply-plan").onclick = () => {
    service.value = chosen.service;
    service.dispatchEvent(new Event("input", { bubbles: true }));
    attachDetails(details, "#planner");
  };
  planner.addEventListener("input", update);
  loadCatalog();
  update();
  planner.hidden = false;
  renderPriceIndexes();
  for (const [i, section] of ["#up-plans", "#ecommerce-plans"].entries()) {
    const jump = document.createElement("a");
    jump.href = "#planner";
    jump.className = "plan-jump";
    jump.textContent = i ? "Find my store plan ↑" : "Find my website plan ↑";
    jump.onclick = () => {
      planner.querySelectorAll("[name=kind]")[i].checked = true;
      update();
    };
    $(section + " .up-head").append(jump);
  }

  // INR / SGD / USD currency toggle keeping all cards, planner & mobile index synced.
  const currencyButtons = Array.from(document.querySelectorAll("[data-currency]"));
  const currencyNote = $("#currency-note");
  const noteByCurrency = {
    INR: "Showing prices in INR (India) · Singapore: SGD 249–349",
    SGD: "Singapore guide pricing: business sites SGD 249–349",
    USD: "Showing international guide pricing in USD",
  };
  function applyCurrency(code) {
    const attr = "data-" + code.toLowerCase();
    for (const el of document.querySelectorAll("[data-inr]")) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      if (value.includes("|")) {
        const [cur, amt] = value.split("|");
        const curEl = el.querySelector(".up-cur, .cur");
        const amtEl = el.querySelector(".up-amount, .amount");
        if (curEl) curEl.textContent = cur;
        if (amtEl) amtEl.textContent = amt;
      } else {
        el.textContent = value;
      }
    }
    for (const btn of currencyButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.currency === code));
    }
    if (currencyNote && noteByCurrency[code]) currencyNote.textContent = noteByCurrency[code];
    try {
      localStorage.setItem("vertex-currency", code);
    } catch {}
    loadCatalog();
    update();
    renderPriceIndexes();
  }
  if (currencyButtons.length) {
    for (const btn of currencyButtons) {
      btn.addEventListener("click", () => applyCurrency(btn.dataset.currency));
    }
    let saved = "INR";
    try {
      const stored = localStorage.getItem("vertex-currency");
      if (stored && ["INR", "SGD", "USD"].includes(stored)) saved = stored;
    } catch {}
    if (saved !== "INR") applyCurrency(saved);
  }
}
initPlanner();

// Pin coordinates are percentages of the two uncropped project previews.
const notes = {
  "portfolio-ark.jpg": [
    [
      43,
      76,
      "A name you can walk into",
      "Look between the grass and the gate. The letters ARK stand inside the scene, giving the designer’s name a place in the world he creates.",
    ],
    [
      81,
      24,
      "Why the roofline stands out",
      "The moon echoes the red lanterns. Against that glow, the dark outline of the gate is easy to pick out.",
    ],
    [
      20,
      27,
      "Read or skip ahead",
      "The chapter label keeps your place. If you came to hire the designer, the menu takes you straight to his work, process or contact details.",
    ],
  ],
  "portfolio-living.jpg": [
    [
      58,
      43,
      "A closer look",
      "The glass cards bring the moss and water up close. Their pale backgrounds keep the words easy to read as the landscape moves.",
    ],
    [
      35,
      74,
      "Where your eye goes next",
      "Follow the ridge from the lower left. Its slope draws your eye from Jay’s headline to the notes floating above it.",
    ],
    [
      62,
      17,
      "Five chapters, one menu",
      "A single row of links leaves room for the opening scene. Visitors can go straight to a project or find Jay’s contact details in one step.",
    ],
  ],
};
function initNotes() {
  const dialog = $("#case-viewer");
  if (!dialog.showModal) return;
  const pins = $(".pins");
  function openNotes(card, preview, points) {
    const image = $(".case-art img");
    image.src = preview.src;
    image.alt = preview.alt;
    $("#case-title").textContent = text(card, ".card-title").split(" — ")[0];
    $(".case-live").href = card.querySelector(".card-link").href;
    pins.replaceChildren();
    for (const [i, [left, top, title, copy]] of points.entries()) {
      const pin = document.createElement("button");
      pin.style.left = left + "%";
      pin.style.top = top + "%";
      pin.textContent = i + 1;
      pin.setAttribute("aria-label", i + 1 + ". " + title);
      pin.onclick = () => {
        for (const item of pins.children) item.setAttribute("aria-pressed", String(pin === item));
        $(".case-caption strong").textContent = title;
        $(".case-caption p").textContent = copy;
      };
      pins.append(pin);
    }
    pins.firstChild.click();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  $(".case-close").onclick = () => dialog.close();
  for (const button of document.querySelectorAll(".inspect")) {
    const card = button.closest("article");
    const preview = card.querySelector("img");
    const points = notes[preview.getAttribute("src")];
    if (!points) continue;
    button.hidden = false;
    button.setAttribute("aria-label", "Inside the design of " + text(card, ".card-title"));
    button.onclick = () => openNotes(card, preview, points);
  }
}
initNotes();
