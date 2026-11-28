import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/inter-tight";
import "./style.css";

import {
  initScroll,
  runLoader,
  initHeadings,
  initWords,
  initImages,
  initFeatured,
  initProcess,
  initNav,
  initCursor,
  initMarquee,
  fadeUp,
  ScrollTrigger,
} from "./modules/motion.js";
import { initListings } from "./modules/listings.js";
import { initModal } from "./modules/modal.js";
import { initClock, initMap, initCalculator, initValuation, initContact, initJournal } from "./modules/widgets.js";

initScroll();
initNav();
initCursor();
initClock();
initListings();
initModal();
initMap();
initCalculator();
initValuation();
initContact();
initJournal();

runLoader().then(() => {
  initHeadings();
  initWords();
  initImages();
  initFeatured();
  initProcess();
  initMarquee();
  fadeUp(".card", ".js-grid");
  fadeUp(".person h3, .person p", ".team__grid");
  fadeUp(".calc__controls > *, .calc__result", ".calc__body");
  fadeUp(".hood-card", ".hoods__wrap");
  ScrollTrigger.refresh();
});

window.addEventListener("load", () => ScrollTrigger.refresh());

// Lazy images can change the page height late (mostly on phones): re-measure once they land.
let refreshTimer;
document.querySelectorAll("img").forEach((img) => {
  if (img.complete) return;
  img.addEventListener("load", () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
  }, { once: true });
});
