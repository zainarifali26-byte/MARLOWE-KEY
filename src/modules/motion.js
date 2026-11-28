import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);

export const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
export let lenis = null;

/* Smooth scroll, synced with ScrollTrigger */
export function initScroll() {
  // Phones and tablets keep their own native momentum scroll; Lenis is only for mouse and trackpad.
  if (reduced || !finePointer) return;
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4) });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    const target = id === "#top" ? 0 : document.querySelector(id);
    if (target === null) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: id === "#top" ? 0 : -40 });
  });
}

export function scrollToEl(el) {
  if (lenis) lenis.scrollTo(el, { offset: -40 });
  else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
}

/* Loader: counter, then the two panels part */
export function runLoader() {
  const loader = document.querySelector(".loader");
  const count = loader.querySelector(".js-count");
  document.body.classList.add("is-loading");
  const done = () => {
    document.body.classList.remove("is-loading");
    loader.remove();
  };
  if (reduced) {
    done();
    return Promise.resolve();
  }
  const hero = document.querySelector(".hero__media img");
  const imgReady = hero.complete ? Promise.resolve() : new Promise((r) => hero.addEventListener("load", r, { once: true }));
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  const state = { v: 0 };

  return new Promise((resolve) => {
    let ready = false;
    let waiting = false;
    const tl = gsap.timeline({ onComplete: () => { done(); resolve(); } });
    tl.to(state, {
      v: 100,
      duration: 1.6,
      ease: "power2.inOut",
      onUpdate: () => (count.textContent = Math.round(state.v)),
    });
    // Hold at 100% only until the hero image and fonts are in; never deadlock.
    tl.add(() => {
      if (!ready) {
        waiting = true;
        tl.pause();
      }
    });
    const go = () => {
      if (ready) return;
      ready = true;
      if (waiting) tl.resume();
    };
    Promise.all([imgReady, fonts]).then(go);
    setTimeout(go, 6000); // safety net on very slow connections
    tl.to(".loader__inner", { autoAlpha: 0, y: -30, duration: 0.5, ease: "power2.in" });
    tl.to(".loader__panel--a", { yPercent: -100, duration: 1.1, ease: "expo.inOut" }, "<0.2");
    tl.to(".loader__panel--b", { yPercent: 100, duration: 1.1, ease: "expo.inOut" }, "<");
    tl.add(() => heroIntro(), "<0.35");
  });
}

/* Hero entrance */
function heroIntro() {
  const title = document.querySelector(".hero__title");
  const split = SplitText.create(title, { type: "lines,words", linesClass: "split-line", mask: "lines" });
  const tl = gsap.timeline();
  tl.fromTo(".hero__media img", { scale: 1.3 }, { scale: 1.06, duration: 2.4, ease: "expo.out" }, 0);
  tl.from(split.words, { yPercent: 110, duration: 1.3, stagger: 0.06, ease: "expo.out" }, 0.2);
  tl.from(".hero__eyebrow, .hero__sub", { y: 24, autoAlpha: 0, duration: 1, stagger: 0.1, ease: "expo.out" }, 0.55);
  tl.from(".search", { y: 40, autoAlpha: 0, duration: 1.2, ease: "expo.out" }, 0.75);
  tl.from(".hero__meta", { autoAlpha: 0, duration: 1 }, 1);
  tl.from(".nav", { yPercent: -100, duration: 1, ease: "expo.out" }, 0.6);
}

/* Section headings: words rise from a mask */
export function initHeadings() {
  if (reduced) return;
  document.querySelectorAll(".js-split").forEach((el) => {
    if (el.classList.contains("hero__title")) return;
    const split = SplitText.create(el, { type: "lines,words", linesClass: "split-line", mask: "lines" });
    gsap.from(split.words, {
      yPercent: 115,
      duration: 1.2,
      stagger: 0.05,
      ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 85%" },
    });
  });
  gsap.utils.toArray(".eyebrow").forEach((el) => {
    gsap.from(el, { autoAlpha: 0, x: -16, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
  });
}

/* Manifesto: words light up as you scroll */
export function initWords() {
  const el = document.querySelector(".js-words");
  if (!el) return;
  const split = SplitText.create(el, { type: "words", wordsClass: "w" });
  if (reduced) return;
  gsap.to(split.words, {
    opacity: 1,
    stagger: 0.1,
    ease: "none",
    scrollTrigger: { trigger: el, start: "top 75%", end: "bottom 45%", scrub: true },
  });
}

/* Image reveals and parallax */
export function initImages() {
  if (reduced) return;
  gsap.utils.toArray(".reveal-img").forEach((fig) => {
    const img = fig.querySelector("img");
    gsap.fromTo(fig, { clipPath: "inset(18% 12% 18% 12%)" }, {
      clipPath: "inset(0% 0% 0% 0%)",
      duration: 1.6,
      ease: "expo.out",
      scrollTrigger: { trigger: fig, start: "top 85%" },
    });
    gsap.to(img, {
      scale: 1,
      yPercent: (Number(fig.dataset.speed) || 0) * 60,
      ease: "none",
      scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true },
    });
  });
  [".sell__media img", ".cta__media img"].forEach((sel) => {
    const img = document.querySelector(sel);
    if (!img) return;
    gsap.fromTo(img, { yPercent: -12 }, {
      yPercent: 0,
      ease: "none",
      scrollTrigger: { trigger: img.closest("section"), start: "top bottom", end: "bottom top", scrub: true },
    });
  });
  gsap.to(".hero__media img", {
    yPercent: 14,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });
  gsap.to(".hero__content", {
    y: -80,
    autoAlpha: 0.2,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });
}

/* Featured residence: pinned sideways gallery on wide screens */
export function initFeatured() {
  const section = document.querySelector(".featured");
  const track = document.querySelector(".js-featured-track");
  const bar = document.querySelector(".js-featured-progress");
  const mm = gsap.matchMedia();

  mm.add("(min-width: 861px)", () => {
    if (reduced) return;
    const distance = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
      },
    });
    track.querySelectorAll(".featured__frame img").forEach((img) => {
      gsap.fromTo(img, { xPercent: -8 }, {
        xPercent: 0,
        ease: "none",
        scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
      });
    });
  });

  // Phones: each photo opens from a clipped frame and settles its zoom as you scroll.
  mm.add("(max-width: 860px)", () => {
    if (reduced) return;
    track.querySelectorAll(".featured__frame").forEach((fig) => {
      const img = fig.querySelector("img");
      gsap.fromTo(fig, { clipPath: "inset(12% 8% 12% 8% round 4px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 4px)",
        ease: "none",
        scrollTrigger: { trigger: fig, start: "top 95%", end: "top 45%", scrub: 0.6 },
      });
      gsap.fromTo(img, { scale: 1.25 }, {
        scale: 1,
        ease: "none",
        scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  });

  // Count-up for the spec numbers
  document.querySelectorAll(".js-num").forEach((el) => {
    const to = Number(el.dataset.to);
    const fmt = (v) => (el.hasAttribute("data-comma") ? Math.round(v).toLocaleString("en-US") : Math.round(v));
    if (reduced) return;
    const s = { v: 0 };
    el.textContent = fmt(0);
    gsap.to(s, {
      v: to,
      duration: 1.8,
      ease: "power3.out",
      onUpdate: () => (el.textContent = fmt(s.v)),
      scrollTrigger: { trigger: el, start: "top 90%" },
    });
  });
}

/* Process: the line draws as you scroll */
export function initProcess() {
  const line = document.querySelector(".js-process-line");
  if (!line) return;
  if (reduced) {
    line.style.strokeDashoffset = 0;
    return;
  }
  gsap.to(line, {
    strokeDashoffset: 0,
    ease: "none",
    scrollTrigger: { trigger: ".process__wrap", start: "top 70%", end: "bottom 60%", scrub: true },
  });
  gsap.utils.toArray(".process__steps li").forEach((li) => {
    gsap.from(li, { autoAlpha: 0, y: 40, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: li, start: "top 82%" } });
  });
}

/* Generic fade-up for cards and blocks */
export function fadeUp(targets, trigger) {
  if (reduced) return;
  gsap.from(targets, {
    autoAlpha: 0,
    y: 50,
    duration: 1.2,
    stagger: 0.08,
    ease: "expo.out",
    scrollTrigger: { trigger: trigger || targets, start: "top 85%" },
  });
}

/* Nav: solid after the hero, hides on scroll down */
export function initNav() {
  const nav = document.querySelector(".nav");
  let last = 0;
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => {
      const y = self.scroll();
      nav.classList.toggle("is-solid", y > window.innerHeight * 0.85);
      const down = y > last && y > 300;
      nav.classList.toggle("is-hidden", down && !document.body.classList.contains("menu-open"));
      last = y;
    },
  });

  // Active link
  document.querySelectorAll(".nav__links a").forEach((a) => {
    const sec = document.querySelector(a.getAttribute("href"));
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: "top 50%",
      end: "bottom 50%",
      onToggle: (self) => a.classList.toggle("is-active", self.isActive),
    });
  });

  // Mobile menu
  const burger = document.querySelector(".js-burger");
  const menu = document.getElementById("mobile-menu");
  const close = () => {
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
    menu.hidden = true;
    document.body.classList.remove("menu-open");
    lenis?.start();
  };
  burger.addEventListener("click", () => {
    const open = burger.getAttribute("aria-expanded") !== "true";
    if (!open) return close();
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Close menu");
    menu.hidden = false;
    document.body.classList.add("menu-open");
    nav.classList.add("is-solid");
    lenis?.stop();
    if (!reduced) gsap.from(menu.children, { y: 40, autoAlpha: 0, stagger: 0.05, duration: 0.7, ease: "expo.out" });
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      close();
      burger.focus();
    }
  });
}

/* Custom cursor and magnetic buttons (fine pointers only) */
export function initCursor() {
  if (!finePointer || reduced) return;
  const cursor = document.querySelector(".cursor");
  const xTo = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
  window.addEventListener("pointermove", (e) => {
    cursor.style.opacity = 1;
    xTo(e.clientX);
    yTo(e.clientY);
  });
  document.addEventListener("pointerover", (e) => {
    const view = e.target.closest("[data-cursor='view']");
    const link = !view && e.target.closest("a, button, select, input, label");
    cursor.classList.toggle("is-view", Boolean(view));
    cursor.classList.toggle("is-link", Boolean(link));
  });
  document.addEventListener("pointerleave", () => (cursor.style.opacity = 0));

  document.querySelectorAll(".magnetic").forEach((btn) => {
    const x = gsap.quickTo(btn, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    const y = gsap.quickTo(btn, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.25);
      y((e.clientY - r.top - r.height / 2) * 0.35);
    });
    btn.addEventListener("pointerleave", () => {
      x(0);
      y(0);
    });
  });
}

/* Marquee speeds up with scroll velocity */
export function initMarquee() {
  if (reduced) return;
  const loop = gsap.to(".marquee__track", { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => {
      const v = Math.min(Math.abs(self.getVelocity()) / 500, 5);
      gsap.to(loop, { timeScale: 1 + v, duration: 0.2, overwrite: true });
      gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.2, ease: "power2.out" });
    },
  });
}

export { gsap, ScrollTrigger };
