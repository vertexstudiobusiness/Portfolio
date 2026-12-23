// Vertex adaptations of React Bits by David Haz (vendor/react-bits-LICENSE.md).
// https://github.com/DavidHDev/react-bits/tree/main/src/content/Components
const enabled = () => document.documentElement.classList.contains("in-motion");
const all = (selector) => document.querySelectorAll(selector);

// Border Glow. Track the angle in screen space, and brightness relative to the nearest edge.
for (const card of all(".up-plan, #ecommerce-plans .card, .app-option, .tier-choice, .form-card")) {
  card.classList.add("lit-edge");
  const rim = document.createElement("span");
  rim.className = "edge-light";
  rim.setAttribute("aria-hidden", "true");
  card.append(rim);
  card.addEventListener("pointermove", (event) => {
    if (!enabled() || event.pointerType === "touch") return;
    const box = card.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const edge = Math.min(1, 2 * Math.max(Math.abs(x) / box.width, Math.abs(y) / box.height));
    rim.style.setProperty("--bearing", Math.atan2(y, x) + Math.PI / 2 + "rad");
    rim.style.setProperty("--shine", 0.32 + 0.68 * edge);
  });
}

// Pixel Card. A single transparent layer follows the active service.
// One finite wave is enough to leave the prices still while comparing them.
const pixels = document.createElement("canvas");
pixels.className = "pixels";
pixels.setAttribute("aria-hidden", "true");
let wave;
function ripple(card, event) {
  if (!enabled()) return;
  const ctx = pixels.getContext("2d");
  if (!ctx) return;
  cancelAnimationFrame(wave);
  card.append(pixels);
  const w = (pixels.width = card.clientWidth);
  const h = (pixels.height = card.clientHeight);
  const box = card.getBoundingClientRect();
  const ox = event ? event.clientX - box.left : w / 2;
  const oy = event ? event.clientY - box.top : h / 2;
  const cells = [];
  const radius = Math.hypot(w, h);
  for (let x = 5; x < w; x += 10)
    for (let y = 5; y < h; y += 10) {
      cells.push({
        x,
        y,
        delay: (Math.hypot(x - ox, y - oy) / radius) * 700 + Math.random() * 110,
        size: 2 + Math.random() * 5,
        gold: Math.random() < 0.15,
      });
    }
  const start = performance.now();
  const dark = card.classList.contains("custom");
  function draw(now) {
    ctx.clearRect(0, 0, w, h);
    const elapsed = now - start;
    if (!enabled() || elapsed > 1620) return pixels.remove();
    for (const cell of cells) {
      const t = (elapsed - cell.delay) / 800;
      if (t <= 0 || t >= 1) continue;
      const size = cell.size * Math.sin(Math.PI * t);
      ctx.fillStyle = cell.gold ? "#ffbb49" : dark ? "#65ffdf" : "#00ae98";
      ctx.fillRect(cell.x - size / 2, cell.y - size / 2, size, size);
    }
    wave = requestAnimationFrame(draw);
  }
  wave = requestAnimationFrame(draw);
}
for (const card of all(".up-service")) {
  card.addEventListener("pointerenter", (event) => ripple(card, event));
  card.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) ripple(card);
  });
}

// Decay Card. Apply a short noise displacement to the original responsive image.
// Share the filter and detach it completely at rest.
const displacement = document.querySelector("#liquid feDisplacementMap");
let activeImage,
  decay,
  strength = 0,
  previous = 0;
function fade(now) {
  strength *= Math.exp(-Math.max(0, now - previous) / 235);
  previous = now;
  if (!enabled() || strength < 0.5) {
    activeImage.classList.remove("melting");
    activeImage = null;
    return;
  }
  displacement.setAttribute("scale", strength);
  decay = requestAnimationFrame(fade);
}
for (const link of all("#portfolio .card-img")) {
  let last;
  function disturb(event) {
    if (!enabled()) return;
    const image = link.querySelector("img");
    if (!image.naturalWidth) return;
    const speed = last
      ? Math.hypot(event.clientX - last.x, event.clientY - last.y) / Math.max(8, event.timeStamp - last.t)
      : 1;
    last = { x: event.clientX, y: event.clientY, t: event.timeStamp };
    if (activeImage !== image) {
      activeImage?.classList.remove("melting");
      activeImage = image;
      image.classList.add("melting");
      strength = 0;
      previous = performance.now();
    }
    strength = Math.max(strength, Math.min(56, speed * 36));
    cancelAnimationFrame(decay);
    decay = requestAnimationFrame(fade);
  }
  link.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") disturb(event);
  });
  link.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch") disturb(e);
  });
  link.addEventListener("pointerleave", () => (last = null));
}

// Flowing Menu. Keep each original link as the single accessible destination.
const artwork = ["vertex", "amber-orbit", "silver-knot", "sunset", "loop"];
all(".foot-row nav a").forEach((link, i) => {
  const label = link.textContent;
  const band = document.createElement("span");
  band.className = "flow-band";
  band.setAttribute("aria-hidden", "true");
  const track = document.createElement("span");
  track.className = "flow-track";
  for (let n = 0; n < 10; n++) {
    const item = document.createElement("span");
    item.append(label);
    track.append(item);
  }
  track.style.setProperty("--art", "url(compact/" + artwork[i % artwork.length] + ".webp)");
  band.append(track);
  link.append(band);
  link.addEventListener("pointerenter", (e) => {
    if (!enabled()) return;
    const box = link.getBoundingClientRect();
    const from = e.clientY < box.top + box.height / 2 ? "-100%" : "100%";
    band.animate([{ transform: "translateY(" + from + ")" }, { transform: "translateY(0)" }], {
      duration: 420,
      easing: "cubic-bezier(.2,.8,.2,1)",
    });
  });
});

// Move the reflected light on the surface under the pointer only.
const precise = matchMedia("(hover:hover) and (pointer:fine)");
for (const surface of all(
  ".site-head,.scene-dock,.intro .talk,.steps .step,.app-option,.estimate,.up-meal,#portfolio .card:not(.project-note),.up-plan--featured,#ecommerce-plans .card:nth-child(2)",
)) {
  surface.classList.add("reflective");
  let frame;
  surface.addEventListener("pointermove", (event) => {
    if (frame || !enabled() || !precise.matches) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const rect = surface.getBoundingClientRect();
      surface.style.setProperty(
        "--light-x",
        Math.round((100 * (event.clientX - rect.left)) / rect.width) + "%",
      );
    });
  });
}
