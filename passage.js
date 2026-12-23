// The corridor is a series of parallel planes in world space. Bake the
// illuminated rim once, then project each plane at its own camera depth.
function surface(width, height) {
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  return layer.getContext("2d");
}

function aperture(ctx, w, h, inset) {
  const radius = Math.min(w, h) * 0.28 - inset;
  ctx.beginPath();
  ctx.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, [radius, radius, radius * 0.45, radius * 0.45]);
}

function makeFrame(w, h) {
  const ctx = surface(w, h);
  const metal = ctx.createLinearGradient(0, 0, w, h);
  ["#0a1926", "#406065", "#041320", "#113240", "#06232e", "#355561", "#020b11"].forEach((c, i) =>
    metal.addColorStop(i / 6, c),
  );
  for (const [inset, color] of [
    [0, "#477782"],
    [2, metal],
    [11, "#102836"],
    [14, "#609697"],
    [16, "#05202a"],
    [27, "#4cc5b3"],
    [29, "#001218"],
    [44, "#0b3542"],
  ]) {
    aperture(ctx, w, h, inset);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.shadowColor = "#38ffd7";
  ctx.strokeStyle = "#8fffe7";
  aperture(ctx, w, h, 46);
  for (const blur of [32, 14, 4]) {
    ctx.shadowBlur = blur;
    ctx.lineWidth = blur === 4 ? 2 : 4;
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#05131e";
  aperture(ctx, w, h, 53);
  ctx.fill();
  ctx.fillStyle = "#ffd791";
  ctx.shadowColor = "#ffb03a";
  ctx.shadowBlur = 12;
  for (const x of [18, w - 23]) {
    ctx.fillRect(x, h * 0.39, 5, h * 0.22);
    for (let i = 0; i < 6; i++) ctx.fillRect(x, h * 0.64 + i * 9, 5, 3);
  }
  ctx.fillStyle = "#c8fff5";
  ctx.shadowColor = "#51ffdf";
  ctx.fillRect(w * 0.38, 21, w * 0.24, 6);
  ctx.fillRect(w * 0.43, h - 26, w * 0.14, 3);
  return ctx.canvas;
}

function makeDoor(w, h) {
  const ctx = surface(w, h);
  const light = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.62);
  light.addColorStop(0, "#116d68");
  light.addColorStop(0.65, "#05202d");
  light.addColorStop(1, "#020b11");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#abfff51c";
  for (let x = 0; x < w; x += 9) ctx.fillRect(x, 0, 2, h);
  ctx.fillStyle = "#afffee";
  ctx.fillRect(w / 2 - 1, 0, 2, h);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) * (0.31 + i * 0.027), 0, 2 * Math.PI);
    ctx.strokeStyle = i === 1 ? "#ffda9066" : "#a8fff54d";
    ctx.lineWidth = 2;
    ctx.setLineDash(i === 1 ? [3, 9] : []);
    ctx.stroke();
  }
  return ctx.canvas;
}

export function passage(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !ctx.roundRect) return;
  // Limit the number of blended layers drawn on small touch screens.
  const mobile = matchMedia("(pointer: coarse) and (max-width: 960px)").matches;
  const ratio = Math.min(mobile ? 1 : 1.5, Math.sqrt((mobile ? 360000 : 760000) / (innerWidth * innerHeight)));
  const width = (canvas.width = Math.round(innerWidth * ratio));
  const height = (canvas.height = Math.round(innerHeight * ratio));
  const portrait = width < height;
  const w = portrait ? 740 : 1000,
    h = portrait ? 900 : 740;
  const rim = makeFrame(w, h),
    door = makeDoor(w, h);
  const focal = Math.min(width, height) * 0.00152;
  // Distance between ribs is fixed. Only the camera and the door panels move.
  let lastDraw = -Infinity;
  return ({ travel, open }) => {
    const now = performance.now();
    if (mobile && now - lastDraw < 31 && open < 1) return;
    lastDraw = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#031620";
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i <= 8; i++) {
      const depth = 0.19 + i * 0.25 - travel;
      if (depth <= 0) continue;
      const scale = focal / depth;
      if (i < 8 && scale * (w - 160) > width * 1.6 && scale * (h - 160) > height * 1.6) continue;
      ctx.setTransform(scale, 0, 0, scale, width / 2, height / 2);
      ctx.rotate((8 - i) * 0.019);
      ctx.translate(-w / 2, -h / 2);
      ctx.drawImage(rim, 0, 0);
    }
    ctx.save();
    aperture(ctx, w, h, 53);
    ctx.clip();
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      const x = (i * w) / 2;
      ctx.drawImage(door, x, 0, w / 2, h, x + ((i ? 1 : -1) * open * w) / 2, 0, w / 2, h);
    }
    ctx.restore();
  };
}
