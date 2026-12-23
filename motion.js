import { setupEntrance } from "./entrance.js";
// All text and actions start visible in the HTML. Animate only live elements,
// and release their effects when they finish or move out of the viewport.
const root = document.documentElement;
const system = matchMedia("(prefers-reduced-motion: reduce)");
const toggle = document.querySelector(".motion-toggle");
const track = document.querySelector(".reading-track");
const key = "vertex-reduce-motion";
let paused = false;
try {
  paused = localStorage.getItem(key) === "yes";
} catch {
  /* Private storage can be disabled. */
}

function updateProgress() {
  const distance = root.scrollHeight - root.clientHeight;
  track.style.transform = "scaleX(" + (distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0) + ")";
}
addEventListener("scroll", updateProgress, { passive: true });
addEventListener("resize", updateProgress);
if ("ResizeObserver" in window) new ResizeObserver(updateProgress).observe(document.body);
updateProgress();

document.querySelectorAll(".mobile-nav a").forEach((link, i) => link.style.setProperty("--order", i));

// Draw a family of hairlines that echo the flutes on the glass. Varying
// the two control points separates the strands through the middle.
for (const band of document.querySelectorAll(".connect,#up-maintenance,#templates .panel,.closing")) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "filament");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 1200 400");
  svg.setAttribute("preserveAspectRatio", "none");
  for (let i = 0; i < 11; i++) {
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute(
      "d",
      `M-10 ${65 + i * 11} C340 ${590 - i * 18} 775 ${35 + i * 39} 1210 ${190 - i * 12}`,
    );
    path.setAttribute("pathLength", "1");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", i === 6 ? "#ffd192" : "currentColor");
    path.setAttribute("stroke-opacity", i === 6 ? ".85" : ".48");
    path.setAttribute("stroke-width", i === 6 ? "1.2" : ".7");
    path.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(path);
  }
  band.prepend(svg);
}

const running = new Set();
const touch = matchMedia("(pointer:coarse)");
const ease = "cubic-bezier(.18,.6,.22,1)";
function play(el, frames, duration, delay = 0) {
  if (!el || el.matches(":focus-within")) return;
  const animation = el.animate(frames, {
    duration: touch.matches ? duration * 0.68 : duration,
    delay: touch.matches ? delay * 0.6 : delay,
    easing: ease,
    fill: "backwards",
  });
  running.add(animation);
  animation.onfinish = animation.oncancel = () => running.delete(animation);
}
function finishInside(el) {
  for (const anim of running) if (el.contains(anim.effect.target)) anim.cancel();
}

// Keep keyboard and touch destinations immediately usable even mid-animation.
function settle(event) {
  if (!(event.target instanceof Element)) return;
  const target = event.target.closest("article,.app-option,.item,.form-card,.panel,.actions,nav,button,a");
  if (target) finishInside(target);
}
document.addEventListener("focusin", settle);
document.addEventListener("pointerdown", settle);

function intro(docking = false) {
  const first = document.querySelector(".intro");
  const brand = document.querySelector(".brand-card .mark");
  if (!docking)
    play(
      brand,
      [
        { rotate: "-170deg", scale: 0.35, opacity: 0.1 },
        { rotate: "0deg", scale: 1, opacity: 1 },
      ],
      1700,
    );
  play(
    document.querySelector(".wordmark"),
    [{ opacity: 0, translate: "-12px 0" }, { opacity: 1, translate: "0 0" }],
    docking ? 850 : 1300,
    docking ? 880 : 100,
  );
  document.querySelectorAll(".top-nav a,.menu-btn,.motion-toggle").forEach((link, i) => {
    play(
      link,
      [
        { translate: "0 -17px", opacity: 0.12 },
        { translate: "0 0", opacity: 1 },
      ],
      1220,
      80 + i * 85,
    );
  });
  if (scrollY > 30 || location.hash) return;
  play(
    first.querySelector(".label"),
    [
      { translate: "-24px 0", opacity: 0 },
      { translate: "0 0", opacity: 1 },
    ],
    1300,
  );
  first.querySelectorAll("h1 > span").forEach((line, i) => {
    play(
      line,
      [
        {
          transform: "perspective(820px) translateY(46%) rotateX(-46deg)",
          opacity: 0.06,
        },
        {
          transform: "perspective(820px) translateY(0) rotateX(0deg)",
          opacity: 1,
        },
      ],
      1570,
      80 + i * 155,
    );
  });
  for (const [i, el] of first.querySelectorAll("p,.actions a").entries()) {
    play(
      el,
      [
        { translate: "0 18px", opacity: 0.12 },
        { translate: "0 0", opacity: 1 },
      ],
      1230,
      390 + i * 120,
    );
  }
  play(
    document.querySelector(".model"),
    [
      { opacity: 0.38, scale: 0.73, rotate: "-16deg" },
      { opacity: 1, scale: 1, rotate: "0deg" },
    ],
    2110,
  );
  for (const [i, button] of document.querySelectorAll(".landscapes button").entries()) {
    play(
      button,
      [
        { opacity: 0, scale: 0.45 },
        { opacity: 1, scale: 1 },
      ],
      1000,
      550 + i * 100,
    );
  }
  play(document.querySelector(".scroll"), [{ opacity: 0 }, { opacity: 1 }], 1450, 660);
}

// Sibling groups share a short stagger when they enter together. A phone
// scrolling one card at a time never has to wait for previous cards.
const cues = new Map();
function cue(selector, kind) {
  document.querySelectorAll(selector).forEach((el) => cues.set(el, kind));
}
cue(".eyebrow,.up-head .up-plan-name,.card-category,.contact-email,.up-svc-note,.closing .foot-row", "line");
cue("h2:not(#case-title)", "headline");
cue(
  ".sub,.up-sub,.connect p,.step p,.card-desc,.closing .lede,.step-copy,.card-title,.step h3,.form-card h3",
  "copy",
);
cue("#portfolio .card-img", "project");
cue(
  ".up-badge,.price-links a,.card-tags .tag,.inspect,.card-link,.closing .actions a,.up-cta,.btn-cta,.panel .actions a,.submit-row",
  "accent",
);
cue(
  ".tier-choice,.chatbot-offer,.app-option,.steps .step,.up-service,.up-meal,#templates .panel,.project-note,.form-card,.estimate",
  "panel",
);
cue(".well img,.contact-art,.up-ico,.step-number", "turn");
cue(".samples a,.tier-art,.tier-choice img", "sample");
cue(".up-price-rule", "rule");
cue(
  ".preferences > :is(label,fieldset,select), .price-index a,.template-steps li,.field,#faq .item",
  "row",
);

// An entrance may move its own bounding box across the viewport edge.
// Only re-arm it once it has fully passed a larger outer boundary.
const rearm =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            if (isIntersecting) continue;
            finishInside(target);
            rearm.unobserve(target);
            observer.observe(target);
          }
        },
        { rootMargin: "160px 0px" },
      )
    : null;
const observer =
  "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        const groups = new Map();
        for (const { target: el, isIntersecting, boundingClientRect: rect } of entries) {
          if (!isIntersecting) continue;
          if (!root.classList.contains("in-motion")) continue;
          observer.unobserve(el);
          // Show each reveal once on touch screens, including during fast scrolls.
          if (!touch.matches) rearm.observe(el);
          const group = el.parentElement;
          const position = groups.get(group) || 0;
          groups.set(group, position + 1);
          const delay = Math.min(position, 5) * 85;
          const direction = rect.bottom < innerHeight * 0.32 ? -1 : 1;
          const rise = direction * (innerWidth < 740 ? 36 : 62);
          const side = el.previousElementSibling ? 1 : -1;
          switch (cues.get(el)) {
            case "headline":
              play(
                el,
                [
                  { opacity: 0.14, translate: "0 " + rise * 0.68 + "px", scale: 0.96 },
                  { opacity: 1, translate: "0 0", scale: 1 },
                ],
                1740,
                delay,
              );
              break;
            case "line":
              play(
                el,
                [
                  { opacity: 0.18, translate: "-22px 0" },
                  { opacity: 1, translate: "0 0" },
                ],
                1150,
              );
              break;
            case "project":
              play(
                el,
                [
                  { scale: 0.89, translate: "0 32px", opacity: 0.28 },
                  { scale: 1, translate: "0 0", opacity: 1 },
                ],
                1850,
                el.parentElement.previousElementSibling ? 155 : 0,
              );
              break;
            case "panel":
              play(
                el,
                [
                  {
                    opacity: 0.28,
                    translate: "0 " + rise + "px",
                    rotate: "x " + direction * 11 + "deg",
                    scale: 0.94,
                  },
                  { opacity: 1, translate: "0 0", rotate: "x 0deg", scale: 1 },
                ],
                1650,
                delay,
              );
              break;
            case "turn":
              play(
                el,
                [
                  {
                    transform: "perspective(650px) rotateY(" + side * 76 + "deg) rotateZ(-18deg) scale(.62)",
                    opacity: 0.14,
                  },
                  { transform: "perspective(650px) rotateY(0deg) rotateZ(0deg) scale(1)", opacity: 1 },
                ],
                1760,
                100,
              );
              break;
            case "sample":
              play(
                el,
                [
                  { opacity: .35, translate: "0 32px", rotate: "y " + side * 32 + "deg", scale: .83 },
                  { opacity: 1, translate: "0 0", rotate: "y 0deg", scale: 1 },
                ],
                1720,
                delay,
              );
              break;
            case "rule":
              play(el, [{ scale: "0 1" }, { scale: "1 1" }], 1420, 180);
              break;
            case "row":
              play(
                el,
                [
                  { translate: el.matches(".field") ? "0 12px" : "-15px 0", opacity: 0.45 },
                  { translate: "0 0", opacity: 1 },
                ],
                1060,
                delay,
              );
              break;
            case "accent":
              play(
                el,
                [
                  { opacity: 0.32, translate: "0 12px", scale: 0.95 },
                  { opacity: 1, translate: "0 0", scale: 1 },
                ],
                1100,
                delay,
              );
              break;
            case "copy":
              play(
                el,
                [
                  { opacity: 0.22, translate: "0 " + rise * 0.4 + "px" },
                  { opacity: 1, translate: "0 0" },
                ],
                1360,
                delay,
              );
              break;
          }
        }
      })
    : null;

function configure() {
  const enabled = !system.matches && !paused;
  root.classList.toggle("motion-off", !enabled);
  root.classList.toggle("in-motion", enabled);
  toggle.hidden = system.matches;
  toggle.setAttribute("aria-pressed", String(!enabled));
  toggle.title = enabled ? "Pause scenes and motion" : "Resume scenes and motion";
  observer?.disconnect();
  rearm?.disconnect();
  if (enabled && Element.prototype.animate) {
    for (const el of cues.keys()) observer?.observe(el);
  } else finishInside(root);
  document.dispatchEvent(new Event("motionchange"));
}
system.addEventListener("change", configure);
toggle.addEventListener("click", () => {
  paused = !paused;
  try {
    localStorage.setItem(key, paused ? "yes" : "no");
  } catch {}
  configure();
});
configure();
setupEntrance((docking) => {
  if (Element.prototype.animate) intro(docking);
});
