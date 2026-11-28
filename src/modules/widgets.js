import { gsap } from "gsap";
import { AREAS, HOMES, JOURNAL, usd, img } from "../data.js";
import { reduced, scrollToEl, fadeUp } from "./motion.js";
import { setArea } from "./listings.js";

const $ = (s) => document.querySelector(s);

/* Live Los Angeles clock */
export function initClock() {
  const el = $(".js-clock");
  const fmt = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", timeZone: "America/Los_Angeles" });
  const tick = () => (el.textContent = fmt.format(new Date()));
  tick();
  setInterval(tick, 15000);
}

/* Neighborhood map */
export function initMap() {
  const pins = $(".js-pins");
  pins.innerHTML = AREAS.map(
    (a, i) =>
      `<button class="pin${i === 0 ? " is-on" : ""}" type="button" data-id="${a.id}" style="left:${a.x}%;top:${(a.y / 70) * 100}%" aria-pressed="${i === 0}"><span class="pin__dot"></span><span class="pin__label">${a.name}</span></button>`,
  ).join("");
  let currentArea = AREAS[0];

  const show = (a, animate = true) => {
    currentArea = a;
    pins.querySelectorAll(".pin").forEach((p) => {
      const on = p.dataset.id === a.id;
      p.classList.toggle("is-on", on);
      p.setAttribute("aria-pressed", on);
    });
    const apply = () => {
      $(".js-hood-img").src = img(a.img, true);
      $(".js-hood-name").textContent = a.name;
      $(".js-hood-vibe").textContent = a.vibe;
      $(".js-hood-median").textContent = `$${a.median}M`;
      const n = HOMES.filter((h) => h.area === a.id).length;
      $(".js-hood-homes").textContent = `${n} residence${n === 1 ? "" : "s"}`;
      $(".js-hood-commute").textContent = a.commute;
    };
    if (!animate || reduced) return apply();
    gsap.timeline()
      .to(".hood-card__body > *, .js-hood-img", { autoAlpha: 0, y: 12, duration: 0.25, stagger: 0.02 })
      .add(apply)
      .to(".hood-card__body > *, .js-hood-img", { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.04, ease: "expo.out" });
  };

  pins.addEventListener("click", (e) => {
    const p = e.target.closest(".pin");
    if (p) show(AREAS.find((a) => a.id === p.dataset.id));
  });
  pins.addEventListener("pointerover", (e) => {
    const p = e.target.closest(".pin");
    if (p && p.dataset.id !== currentArea.id) show(AREAS.find((a) => a.id === p.dataset.id));
  });
  $(".js-hood-view").addEventListener("click", () => {
    scrollToEl(document.getElementById("residences"));
    setTimeout(() => setArea(currentArea.id), 700);
  });
  show(AREAS[0], false);

  if (!reduced) {
    gsap.from(".pin", {
      scale: 0,
      autoAlpha: 0,
      duration: 0.8,
      stagger: 0.08,
      ease: "back.out(2)",
      scrollTrigger: { trigger: ".map", start: "top 75%" },
    });
    gsap.from(".map__road, .map__hills", {
      strokeDasharray: 200,
      strokeDashoffset: 200,
      duration: 2.4,
      ease: "power2.out",
      scrollTrigger: { trigger: ".map", start: "top 75%" },
    });
  }
}

/* Mortgage calculator with animated donut */
export function initCalculator() {
  const price = $(".js-c-price");
  const down = $(".js-c-down");
  const rate = $(".js-c-rate");
  const termWrap = $(".js-c-term");
  let term = 30;
  const C = 2 * Math.PI * 48;
  const shown = { total: 0 };

  const fill = (input) => input.style.setProperty("--p", `${((input.value - input.min) / (input.max - input.min)) * 100}%`);

  const update = () => {
    const P = Number(price.value);
    const loan = P * (1 - Number(down.value) / 100);
    const r = Number(rate.value) / 100 / 12;
    const n = term * 12;
    const pi = (loan * r) / (1 - Math.pow(1 + r, -n));
    const tax = (P * 0.012) / 12;
    const ins = (P * 0.0035) / 12;
    const total = pi + tax + ins;

    $(".js-c-price-l").textContent = usd(P);
    $(".js-c-down-l").textContent = `${down.value}% · ${usd(P * (down.value / 100))}`;
    $(".js-c-rate-l").textContent = `${Number(rate.value).toFixed(2)}%`;
    $(".js-c-pi").textContent = usd(pi);
    $(".js-c-tax").textContent = usd(tax);
    $(".js-c-ins").textContent = usd(ins);
    $(".js-c-loan").textContent = usd(loan);
    [price, down, rate].forEach(fill);

    const segs = [pi, tax, ins].map((v) => (v / total) * C);
    let offset = 0;
    ["a", "b", "c"].forEach((k, i) => {
      const el = $(`.js-d-${k}`);
      el.style.strokeDasharray = `${Math.max(segs[i] - 1.5, 0)} ${C}`;
      el.style.strokeDashoffset = `${-offset}`;
      offset += segs[i];
    });

    gsap.to(shown, {
      total,
      duration: reduced ? 0 : 0.6,
      ease: "power3.out",
      overwrite: true,
      onUpdate: () => ($(".js-c-total").textContent = usd(shown.total)),
    });
  };

  [price, down, rate].forEach((el) => el.addEventListener("input", update));
  termWrap.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    termWrap.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
    term = Number(b.dataset.term);
    update();
  });
  update();
}

/* Home valuation, three steps */
export function initValuation() {
  const form = $(".js-valuation");
  const areaSel = $(".js-v-area");
  areaSel.innerHTML = AREAS.map((a) => `<option value="${a.id}">${a.name}</option>`).join("");
  const steps = [...form.querySelectorAll(".v-step")];
  const next = $(".js-v-next");
  const back = $(".js-v-back");
  const sqft = $(".js-v-sqft");
  const err = $(".js-v-error");
  let step = 1;
  let cond = 1;

  form.querySelector(".js-v-cond").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    e.currentTarget.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
    cond = Number(b.dataset.v);
  });

  const go = (to) => {
    const from = steps[step - 1];
    const dest = steps[to - 1];
    step = to;
    $(".js-v-step").textContent = step;
    $(".js-v-bar").style.width = `${(step / 3) * 100}%`;
    back.disabled = step === 1;
    next.querySelector("span").textContent = step === 3 ? "Start again" : step === 2 ? "See my estimate" : "Continue";
    from.classList.remove("is-active");
    dest.classList.add("is-active");
    if (!reduced) gsap.from(dest.children, { y: 20, autoAlpha: 0, stagger: 0.06, duration: 0.7, ease: "expo.out" });
    if (step === 3) reveal();
  };

  const reveal = () => {
    const a = AREAS.find((x) => x.id === areaSel.value);
    const perSqft = (a.median * 1e6) / 3800; // illustrative $/sq ft from the concept median
    const mid = Number(sqft.value) * perSqft * cond;
    const low = { v: 0 };
    const high = { v: 0 };
    const L = $(".js-v-low");
    const H = $(".js-v-high");
    gsap.to(low, { v: mid * 0.92, duration: reduced ? 0 : 1.6, ease: "power3.out", onUpdate: () => (L.textContent = usd(low.v)) });
    gsap.to(high, { v: mid * 1.08, duration: reduced ? 0 : 1.6, ease: "power3.out", onUpdate: () => (H.textContent = usd(high.v)) });
  };

  next.addEventListener("click", () => {
    if (step === 2) {
      const v = Number(sqft.value);
      const ok = v >= 800 && v <= 30000;
      sqft.setAttribute("aria-invalid", ok ? "false" : "true");
      err.textContent = ok ? "" : "Enter a size between 800 and 30,000 sq ft.";
      if (!ok) return sqft.focus();
    }
    go(step === 3 ? 1 : step + 1);
  });
  back.addEventListener("click", () => step > 1 && go(step - 1));
}

/* Contact form: honest, nothing is sent */
export function initContact() {
  const form = $(".js-contact");
  const sel = $(".js-contact-home");
  sel.insertAdjacentHTML("beforeend", HOMES.map((h) => `<option value="${h.id}">${h.name}</option>`).join(""));
  const status = form.querySelector(".contact__status");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    form.name.setAttribute("aria-invalid", name ? "false" : "true");
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    form.email.setAttribute("aria-invalid", emailOk ? "false" : "true");
    if (!name) {
      status.textContent = "Please add your name.";
      return form.name.focus();
    }
    if (!emailOk) {
      status.textContent = "Please add a valid email.";
      return form.email.focus();
    }
    status.textContent = `Thank you, ${name.split(" ")[0]}. This is a concept site, so nothing was sent.`;
  });
}

/* Journal cards */
export function initJournal() {
  const grid = $(".js-journal");
  grid.innerHTML = JOURNAL.map(
    (p) =>
      `<a class="post" href="#journal" data-cursor="view"><figure><img src="${img(p.img)}" alt="" loading="lazy" /></figure><p class="post__meta"><span>${p.tag}</span><span>${p.read}</span></p><h3>${p.title}</h3></a>`,
  ).join("");
  fadeUp(grid.children, grid);
}
