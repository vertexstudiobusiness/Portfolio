import { passage } from "./passage.js";
// A single moving camera rig. Only the rig, doors and badge are animated.
export function setupEntrance(revealHero) {
  const portal = document.querySelector("#entrance");
  const replay = document.querySelector(".replay");
  const skip = portal.querySelector("button");
  const rig = portal.querySelector(".passage");
  const emblem = portal.querySelector(".seal img");
  const brand = document.querySelector(".brand-card .mark");
  const key = "vertex-entered";
  let film, safety, revealed;
  let supported = true;

  function available() {
    return (
      supported &&
      window.gsap &&
      document.documentElement.classList.contains("in-motion") &&
      CSS.supports("transform-style", "preserve-3d")
    );
  }

  function reveal(animate) {
    if (revealed) return;
    revealed = true;
    document.documentElement.classList.remove("entering");
    if (animate) revealHero(true);
    document.dispatchEvent(new Event("studioenter"));
  }

  function finish() {
    if (portal.hidden) return;
    clearTimeout(safety);
    film?.kill();
    film = null;
    rig.width = rig.height = 1;
    document.documentElement.classList.remove("docking");
    portal.classList.remove("open");
    portal.hidden = true;
    reveal(false);
  }

  function play() {
    if (!available() || !portal.hidden) return;
    revealed = false;
    portal.hidden = false;
    document.documentElement.classList.add("entering");
    safety = setTimeout(finish, 3700);
    const gsap = window.gsap;
    try {
      const draw = passage(rig);
      if (!draw) {
        supported = false;
        replay.hidden = true;
        finish();
        return;
      }
      const camera = { travel: 0, open: 0 };
      draw(camera);
      gsap.set([rig, emblem, ".seal span"], { clearProps: "transform,opacity" });
      const from = emblem.getBoundingClientRect();
      const target = brand.getBoundingClientRect();
      const dx = target.left + target.width / 2 - from.left - from.width / 2;
      const dy = target.top + target.height / 2 - from.top - from.height / 2;
      document.documentElement.classList.add("docking");
      film = gsap
        .timeline({ onUpdate: () => draw(camera), onComplete: finish })
        .to(camera, { travel: 1.88, duration: 2.4, ease: "power1.inOut" }, 0)
        .fromTo(
          emblem,
          { rotationY: -48 },
          { rotationY: 0, scale: 1.42, duration: 1.18, ease: "power2.out" },
          0,
        )
        .to(".seal span", { opacity: 0, y: 18, duration: 0.32 }, 0.96)
        .to(camera, { open: 1, duration: 1, ease: "power2.inOut" }, 1.15)
        .call(() => reveal(true), [], 1.24)
        .to(
          emblem,
          { x: dx * 0.42, y: dy * 0.84, rotationY: 45, scale: 0.86, duration: 0.58, ease: "power2.in" },
          1.16,
        )
        .to(
          emblem,
          {
            x: dx,
            y: dy,
            rotationY: 0,
            scale: target.width / from.width,
            duration: 0.67,
            ease: "power3.out",
          },
          1.74,
        )
        .call(() => portal.classList.add("open"), [], 1.8)
        .to(rig, { opacity: 0, duration: 0.38 }, 2.01);
      if (matchMedia("(pointer: coarse) and (max-width: 960px)").matches) film.timeScale(1.5);
    } catch {
      finish();
    }
  }
  replay.onclick = play;
  skip.onclick = finish;
  for (const type of ["wheel", "touchmove", "scroll", "pagehide", "orientationchange", "resize"]) {
    window.addEventListener(type, finish, { passive: true });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key === "Tab") finish();
  });
  document.addEventListener("focusin", (e) => {
    if (!portal.contains(e.target)) finish();
  });
  document.addEventListener("visibilitychange", finish);
  document.addEventListener("motionchange", () => {
    replay.hidden = !available();
    finish();
  });
  replay.hidden = !available();
  const ready = portal.classList.contains("primed");
  portal.classList.remove("primed");
  if (ready && !replay.hidden && !scrollY && !location.hash) {
    try {
      sessionStorage.setItem(key, "yes");
    } catch {}
    play();
  } else if (document.documentElement.classList.contains("in-motion")) revealHero();
}
