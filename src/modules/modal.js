import { gsap } from "gsap";
import { HOMES, usd, areaName, img } from "../data.js";
import { reduced, lenis } from "./motion.js";

const $ = (s) => document.querySelector(s);
let current = null;
let index = 0;
let opener = null;

function showPhoto(i, dir = 1) {
  const stage = $(".js-hm-stage");
  const list = current.gallery;
  index = (i + list.length) % list.length;
  const old = stage.querySelector("img");
  const next = new Image();
  next.src = img(list[index]);
  next.alt = `${current.name}, photo ${index + 1} of ${list.length}`;
  stage.appendChild(next);
  if (reduced || !old) {
    old?.remove();
  } else {
    gsap.fromTo(next, { clipPath: dir > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", scale: 1.12 }, { clipPath: "inset(0 0 0 0%)", scale: 1, duration: 1, ease: "expo.inOut", onComplete: () => old.remove() });
    gsap.to(old, { xPercent: dir > 0 ? -15 : 15, duration: 1, ease: "expo.inOut" });
  }
  document.querySelectorAll(".js-hm-thumbs button").forEach((b, k) => {
    b.classList.toggle("is-on", k === index);
    b.setAttribute("aria-current", k === index ? "true" : "false");
  });
}

function buildDays() {
  const days = $(".js-hm-days");
  const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short" });
  const out = [];
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    out.push(`<button type="button" class="${i === 1 ? "is-on" : ""}" data-date="${d.toDateString()}">${fmt.format(d)}<b>${d.getDate()}</b></button>`);
  }
  days.innerHTML = out.join("");
}

export function openHome(id, from) {
  const h = HOMES.find((x) => x.id === id);
  if (!h) return;
  current = h;
  opener = from || document.activeElement;
  $(".js-hm-area").textContent = `${areaName(h.area)} · ${h.type}`;
  $(".js-hm-title").textContent = h.name;
  $(".js-hm-address").textContent = h.address;
  $(".js-hm-price").textContent = usd(h.price);
  $(".js-hm-specs").innerHTML = [
    ["Beds", h.beds],
    ["Baths", h.baths],
    ["Sq ft", h.sqft.toLocaleString("en-US")],
    ["Lot", h.lot],
  ]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join("");
  $(".js-hm-blurb").textContent = h.blurb;
  $(".js-hm-features").innerHTML = h.features.map((f) => `<li>${f}</li>`).join("");
  $(".js-hm-thumbs").innerHTML = h.gallery
    .map((g, k) => `<button type="button" aria-label="Photo ${k + 1}"><img src="${img(g, true)}" alt="" /></button>`)
    .join("");
  $(".js-hm-stage").innerHTML = "";
  $(".js-hm-status").textContent = "";
  buildDays();
  showPhoto(0);

  const modal = $(".js-home-modal");
  modal.showModal();
  lenis?.stop();
  modal.querySelector(".home-modal__body").scrollTop = 0;
  if (!reduced) {
    gsap.fromTo(modal, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: "expo.out" });
    gsap.from(".home-modal__body > *", { y: 24, autoAlpha: 0, stagger: 0.04, duration: 0.8, ease: "expo.out", delay: 0.1 });
  }
}

export function initModal() {
  const modal = $(".js-home-modal");
  const close = () => modal.close();
  $(".js-close-home").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  modal.addEventListener("close", () => {
    lenis?.start();
    if (opener && document.contains(opener)) opener.focus();
  });
  $(".js-hm-prev").addEventListener("click", () => showPhoto(index - 1, -1));
  $(".js-hm-next").addEventListener("click", () => showPhoto(index + 1, 1));
  $(".js-hm-thumbs").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const k = [...b.parentElement.children].indexOf(b);
    if (k !== index) showPhoto(k, k > index ? 1 : -1);
  });
  modal.addEventListener("keydown", (e) => {
    if (e.target.closest("input, select")) return;
    if (e.key === "ArrowRight") showPhoto(index + 1, 1);
    if (e.key === "ArrowLeft") showPhoto(index - 1, -1);
  });

  // Swipe on touch screens
  let sx = null;
  const stage = $(".home-modal__gallery");
  stage.addEventListener("pointerdown", (e) => (sx = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 50) showPhoto(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    sx = null;
  });

  // Tour picker
  const pick = (sel) =>
    $(sel).addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      e.currentTarget.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
    });
  pick(".js-hm-days");
  pick(".js-hm-times");
  $(".js-hm-book").addEventListener("click", () => {
    const day = $(".js-hm-days .is-on");
    const time = $(".js-hm-times .is-on");
    const date = new Date(day.dataset.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    $(".js-hm-status").textContent = `${current.name} on ${date} at ${time.textContent}. This is a concept demo, so no request was sent.`;
  });
}
