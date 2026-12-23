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

function configure() {
  const enabled = !system.matches && !paused;
  root.classList.toggle("motion-off", !enabled);
  root.classList.toggle("in-motion", enabled);
  toggle.hidden = system.matches;
  toggle.setAttribute("aria-pressed", String(!enabled));
  toggle.title = enabled ? "Reduce motion" : "Enable motion";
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
