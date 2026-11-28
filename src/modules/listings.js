import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { AREAS, HOMES, usd, areaName, img } from "../data.js";
import { reduced, scrollToEl } from "./motion.js";
import { openHome } from "./modal.js";

gsap.registerPlugin(Flip);

const state = { area: "all", max: 20000000, beds: 0, sort: "featured" };
const store = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* storage blocked: keep working in memory */
    }
  },
};
let saved = store.get("mk:saved");
let compare = [];

const $ = (s, r = document) => r.querySelector(s);
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';

function cardHTML(h) {
  return `
  <article class="card" data-id="${h.id}">
    <div class="card__media" data-cursor="view">
      <img src="${img(h.cover)}" alt="${h.name}, ${areaName(h.area)}" loading="lazy" />
      <span class="card__tag">${h.type}</span>
      <button class="card__open" type="button" aria-label="View ${h.name}"></button>
      <button class="card__save" type="button" aria-pressed="${saved.includes(h.id)}" aria-label="Save ${h.name}">${heart}</button>
      <button class="card__compare" type="button" aria-pressed="${compare.includes(h.id)}" aria-label="Add ${h.name} to compare">⇄</button>
      <div class="card__specs" aria-hidden="true"><span>${h.beds} bd</span><span>${h.baths} ba</span><span>${h.sqft.toLocaleString("en-US")} sq ft</span></div>
    </div>
    <div class="card__info">
      <div>
        <h3 class="card__name">${h.name}</h3>
        <p class="card__area">${areaName(h.area)} · ${h.beds} bd · ${h.sqft.toLocaleString("en-US")} sq ft</p>
      </div>
      <span class="card__price">${usd(h.price)}</span>
    </div>
  </article>`;
}

function filtered() {
  let list = HOMES.filter((h) => (state.area === "all" || h.area === state.area) && h.price <= state.max && h.beds >= state.beds);
  if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === "size") list = [...list].sort((a, b) => b.sqft - a.sqft);
  return list;
}

function render(animate = true) {
  const grid = $(".js-grid");
  const list = filtered();
  const flipState = animate && !reduced ? Flip.getState(grid.querySelectorAll(".card")) : null;

  // Reorder existing cards instead of rebuilding, so Flip can animate them.
  const existing = new Map([...grid.querySelectorAll(".card")].map((c) => [c.dataset.id, c]));
  HOMES.forEach((h) => {
    if (!existing.has(h.id)) {
      grid.insertAdjacentHTML("beforeend", cardHTML(h));
      existing.set(h.id, grid.lastElementChild);
    }
  });
  const visible = new Set(list.map((h) => h.id));
  existing.forEach((card, id) => (card.style.display = visible.has(id) ? "" : "none"));
  list.forEach((h) => grid.appendChild(existing.get(h.id)));

  if (flipState) {
    Flip.from(flipState, {
      duration: 0.8,
      ease: "expo.inOut",
      absolute: true,
      stagger: 0.03,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.7, ease: "expo.out" }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: 0.4 }),
    });
  }
  $(".js-result-count").textContent = list.length;
  $(".js-empty").hidden = list.length > 0;
}

function setRangeFill(input) {
  const p = ((input.value - input.min) / (input.max - input.min)) * 100;
  input.style.setProperty("--p", `${p}%`);
}

export function setArea(area) {
  state.area = area;
  document.querySelectorAll(".js-area-chips .chip").forEach((c) => {
    const on = c.dataset.area === area;
    c.classList.toggle("is-on", on);
    c.setAttribute("aria-pressed", on);
  });
  render();
}

function updateSavedUI() {
  const btn = $(".js-open-saved");
  $(".js-saved-count").textContent = saved.length;
  btn.classList.toggle("has-items", saved.length > 0);
}

let inResidences = false;
function updateCompareUI() {
  const tray = $(".js-compare-tray");
  tray.hidden = compare.length === 0 || !inResidences;
  $(".js-compare-count").textContent = compare.length;
  document.querySelectorAll(".card").forEach((c) => {
    c.querySelector(".card__compare").setAttribute("aria-pressed", compare.includes(c.dataset.id));
  });
}

/* Side panel: saved homes or comparison */
function openPanel(kind) {
  const panel = $(".js-panel");
  const body = $(".js-panel-body");
  if (kind === "saved") {
    $(".js-panel-title").textContent = "Saved homes";
    const homes = HOMES.filter((h) => saved.includes(h.id));
    body.innerHTML = homes.length
      ? homes
          .map(
            (h) => `<div class="saved-item"><img src="${img(h.cover, true)}" alt="" /><div><h3>${h.name}</h3><p>${areaName(h.area)} · ${usd(h.price)}</p></div><button type="button" data-view="${h.id}">View</button></div>`,
          )
          .join("")
      : '<p class="panel-empty">Tap the heart on any residence to save it here. Saved homes stay on this device.</p>';
  } else {
    $(".js-panel-title").textContent = "Compare";
    const homes = HOMES.filter((h) => compare.includes(h.id));
    const row = (label, fn) => `<tr><th scope="row">${label}</th>${homes.map((h) => `<td>${fn(h)}</td>`).join("")}</tr>`;
    body.innerHTML = `<table class="compare-table"><thead><tr><th></th>${homes
      .map((h) => `<th scope="col"><img src="${img(h.cover, true)}" alt="" />${h.name}</th>`)
      .join("")}</tr></thead><tbody>
      ${row("Price", (h) => usd(h.price))}
      ${row("Area", (h) => areaName(h.area))}
      ${row("Bedrooms", (h) => h.beds)}
      ${row("Baths", (h) => h.baths)}
      ${row("Interior", (h) => `${h.sqft.toLocaleString("en-US")} sq ft`)}
      ${row("Price / sq ft", (h) => usd(h.price / h.sqft))}
      ${row("Lot", (h) => h.lot)}
      ${row("Built", (h) => h.year)}
      </tbody></table>`;
  }
  panel.showModal();
}

export function initListings() {
  // Chips
  const chips = $(".js-area-chips");
  chips.innerHTML =
    `<button class="chip is-on" type="button" data-area="all" aria-pressed="true">All</button>` +
    AREAS.map((a) => `<button class="chip" type="button" data-area="${a.id}" aria-pressed="false">${a.name}</button>`).join("");
  chips.addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (c) setArea(c.dataset.area);
  });

  // Price
  const price = $(".js-price");
  const priceLabel = $(".js-price-label");
  setRangeFill(price);
  price.addEventListener("input", () => {
    state.max = Number(price.value);
    priceLabel.textContent = usd(state.max);
    setRangeFill(price);
  });
  price.addEventListener("change", () => render());

  // Beds
  $(".js-beds").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    e.currentTarget.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
    state.beds = Number(b.dataset.beds);
    render();
  });

  // Sort
  $(".js-sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    render();
  });

  // Card actions
  $(".js-grid").addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const id = card.dataset.id;
    if (e.target.closest(".card__save")) {
      saved = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
      store.set("mk:saved", saved);
      e.target.closest(".card__save").setAttribute("aria-pressed", saved.includes(id));
      if (!reduced) gsap.fromTo(e.target.closest(".card__save"), { scale: 0.7 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.4)" });
      updateSavedUI();
      return;
    }
    if (e.target.closest(".card__compare")) {
      if (compare.includes(id)) compare = compare.filter((x) => x !== id);
      else if (compare.length < 3) compare = [...compare, id];
      else compare = [...compare.slice(1), id];
      updateCompareUI();
      return;
    }
    if (e.target.closest(".card__open")) openHome(id, e.target.closest(".card__open"));
  });

  // Saved & compare
  $(".js-open-saved").addEventListener("click", () => openPanel("saved"));
  $(".js-open-compare").addEventListener("click", () => openPanel("compare"));
  $(".js-clear-compare").addEventListener("click", () => {
    compare = [];
    updateCompareUI();
  });
  const panel = $(".js-panel");
  $(".js-close-panel").addEventListener("click", () => panel.close());
  panel.addEventListener("click", (e) => {
    if (e.target === panel) panel.close();
    const v = e.target.closest("[data-view]");
    if (v) {
      panel.close();
      openHome(v.dataset.view);
    }
  });

  // Hero search fills the filters, then scrolls to results
  const form = $(".js-hero-search");
  form.area.insertAdjacentHTML("beforeend", AREAS.map((a) => `<option value="${a.id}">${a.name}</option>`).join(""));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    state.max = Number(form.max.value);
    price.value = state.max;
    priceLabel.textContent = usd(state.max);
    setRangeFill(price);
    state.beds = Number(form.beds.value);
    document.querySelectorAll(".js-beds button").forEach((b) => b.classList.toggle("is-on", Number(b.dataset.beds) === state.beds));
    scrollToEl(document.getElementById("residences"));
    setTimeout(() => setArea(form.area.value), 700);
  });

  // Open from the featured section
  document.querySelectorAll(".js-open-home").forEach((b) => b.addEventListener("click", () => openHome(b.dataset.id, b)));

  // The compare tray only shows while the residences grid is on screen.
  new IntersectionObserver(([entry]) => {
    inResidences = entry.isIntersecting;
    updateCompareUI();
  }, { rootMargin: "0px 0px -20% 0px" }).observe(document.getElementById("residences"));

  render(false);
  updateSavedUI();
}
