// A single moving camera rig. Only the rig, doors and badge are animated.
export function setupEntrance(revealHero) {
  const portal = document.querySelector("#entrance");
  const replay = document.querySelector(".replay");
  const skip = portal.querySelector("button");
  const rig = portal.querySelector(".passage");
  const key = "vertex-entered";
  let film, safety, revealed;

  function available() {
    return (
      window.gsap &&
      document.documentElement.classList.contains("in-motion") &&
      CSS.supports("transform-style", "preserve-3d")
    );
  }

  function reveal(animate) {
    if (revealed) return;
    revealed = true;
    document.documentElement.classList.remove("entering");
    if (animate) revealHero();
    document.dispatchEvent(new Event("studioenter"));
  }

  function finish() {
    if (portal.hidden) return;
    clearTimeout(safety);
    film?.kill();
    portal.hidden = true;
    reveal(false);
  }

  function play() {
    if (!available() || !portal.hidden) return;
    revealed = false;
    portal.hidden = false;
    document.documentElement.classList.add("entering");
    safety = setTimeout(finish, 3700);
    const unit = Math.min(innerWidth, innerHeight) / 100;
    const gsap = window.gsap;
    film = gsap
      .timeline({ onComplete: finish })
      .set(portal, { opacity: 1 })
      .fromTo(
        rig,
        { z: -6 * unit, rotationZ: -4 },
        { z: 146 * unit, rotationZ: 0, duration: 2.75, ease: "power1.inOut" },
        0,
      )
      .fromTo(
        ".seal",
        { rotationY: -32, opacity: 0.8 },
        { rotationY: 0, opacity: 1, duration: 0.9, ease: "power3.out" },
        0,
      )
      .fromTo(
        ".gate",
        { xPercent: 0 },
        { xPercent: (i) => (i ? 110 : -110), duration: 1.18, ease: "power3.inOut" },
        1.28,
      )
      .to(".seal", { opacity: 0, scale: 0.76, duration: 0.36 }, 1.16)
      .call(() => reveal(true), [], 1.4)
      .to(portal, { opacity: 0, duration: 0.5 }, 2.12);
  }
  replay.onclick = play;
  skip.onclick = finish;
  for (const type of ["wheel", "touchmove", "scroll", "pagehide", "orientationchange"]) {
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
