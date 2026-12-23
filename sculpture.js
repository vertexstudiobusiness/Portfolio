// Three closed shells. Each ring of the mesh follows the faces of a
// rounded rectangle. Its depth parameter winds the shell around its axis.
const vertex = `#version 300 es
uniform vec2 turn;
uniform int shape;
uniform float reveal;
uniform float arrival;
uniform float travel;
out vec3 point;
out vec2 uv;
out vec3 normal;
out float phase;
const float tau=6.2831853;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

// Smooth three-sided path with a constant-radius fillet at each apex.
vec2 path(float t,float w){
  float sector=floor(t*3.);
  float u=fract(t*3.);
  float a=tau*sector/3.;
  vec2 apex=vec2(0.,-1.86);

  vec2 base=mix(apex,rot(tau/3.)*apex,clamp((u-.38)/.62,0.,1.));
  vec2 n=rot(tau/3.*(min(u/.38,1.)-.5))*vec2(0.,-1.);
  return rot(a)*(base+n*(1.1+w*.63));
}

vec3 position(float t,float side){
  vec2 s=vec2(cos(tau*side),sin(tau*side));
  vec2 profile=s/pow(pow(abs(s.x),10.)+pow(abs(s.y),10.),.1);
  float w=profile.x, d=profile.y;
  vec2 xy=path(t,w);
  float a=tau*t;
  vec3 p;
  if(shape==0){
    xy=rot(.27*d+.13)*xy;
    p=vec3(xy,d*.86+.38*sin(3.*a+.4));
    p.y+=.26;
  } else if(shape==1){

    vec2 cs=vec2(cos(a),sin(a));
    vec2 strip=rot(1.5*a)*vec2(w*.45,d*.99);
    p=vec3(cs*(2.35+strip.x),.87*sin(3.*a)+strip.y);
  } else{
    vec3 c=vec3(sin(a)+2.*sin(2.*a),cos(a)-2.*cos(2.*a),-1.2*sin(3.*a));
    vec3 axis=normalize(vec3(cos(a)+4.*cos(2.*a),-sin(a)+4.*sin(2.*a),-3.6*cos(3.*a)));
    vec3 b=normalize(cross(axis,vec3(0,0,1)));
    p=.94*c+b*w*.49+cross(b,axis)*d*.78;
  }
  // The flutes spiral into alignment at different depths on first entry.
  p.xy=rot(arrival*(.84+.29*p.z))*p.xy;
  p.z+=arrival*.65*sin(3.*a);
  uv=profile;
  p.yz=rot(turn.y-.26)*p.yz;
  p.xz=rot(turn.x+.54)*p.xz;
  // The foreground and rear flutes unwind at different rates.
  p.xy=rot(-.24+travel*(1.52+.13*p.z))*p.xy;
  return p;
}
void main(){
  float t=float(gl_VertexID/65)/150.;
  float side=float(gl_VertexID%65)/64.;
  vec3 along=position(t+.001,side)-position(t-.001,side);
  vec3 across=position(t,side+.001)-position(t,side-.001);
  normal=normalize(cross(along,across));
  phase=side*40.;
  vec3 p=position(t,side);
  point=p;
  float scale=1.-.06*smoothstep(.08,.8,length(turn));
  gl_Position=vec4(p.xy/3.85*scale*reveal,-p.z*.16,1.-.032*p.z);
}`;

// The bands are reflections from a virtual lighting rig. Varying the
// surface normal across each flute keeps highlights attached while moving.
const fragment = `#version 300 es
precision highp float;
uniform int finish;
uniform float travel;
in vec3 point;
in vec2 uv;
in vec3 normal;
in float phase;
out vec4 color;
float line(float v,float w){return 1.-smoothstep(0.,w,abs(v));}
void main(){
  vec3 dx=dFdx(point),dy=dFdy(point);
  vec3 n=normalize(normal);
  vec2 u=uv;
  vec2 slope=vec2(dFdx(phase),dFdy(phase));
  vec3 tangent=normalize(slope.x*dx+slope.y*dy+1.e-8);
  float f=fract(phase);
  float aa=1.-smoothstep(.28,1.,fwidth(phase));
  float groove=sin(6.2831853*f);
  n=normalize(n+tangent*.12*groove*aa);
  vec3 r=reflect(normalize(.032*point-vec3(0,0,1)),n);
  float ndv=abs(n.z);
  float edge=pow(1.-ndv,2.);
  float l=dot(r,normalize(vec3(-.7,.84,.26)));
  float h=dot(r,normalize(vec3(.23,.93,-.33)));
  float b=dot(r,normalize(vec3(.95,.15,.24)));

  float cavity=clamp(.76+point.z*.19+u.x*.21,.16,1.);
  vec3 c=vec3(.004,.041,.055)+vec3(.008,.21,.22)*(.5+.5*r.y);
  c+=vec3(.015,.54,.49)*(line(l-.33,.5)*.64+line(h+.74,.21));
  c*=.83+.17*cos(f*6.2831853);
  c+=vec3(.1,.64,.66)*line(l-.36,.19);
  c+=vec3(.46,.96,.95)*(line(l-.45,.047)+line(h+.83,.055)+.6*line(b-.68,.06));
  c+=vec3(1.,.65,.29)*(line(b+.8,.085)+.8*line(l+.7,.027));
  c+=vec3(.5,1.,.95)*edge;
  c+=vec3(.27,.83,.77)*line(f-.44,.16)*aa*(.34+abs(r.y)*.51);
  // The studio window reflects as a pair of warm strips on the fluted rim.
  float windowLight = dot(r,normalize(vec3(.42,.83,.27)));
  float strip = line(windowLight-.77,.042)+.44*line(windowLight-.68,.02);
  c+=vec3(.97,.84,.61)*strip*(.18+.82*edge);
  c+=vec3(.08,.19,.15)*smoothstep(.05,.9,r.y)*(.35+.65*aa);
  c*=cavity;
  float trim=max(line(abs(u.x)-.949,.029),line(abs(u.y)-.949,.029));
  c+=trim*mix(vec3(.062,.25,.23),vec3(.89,1.,.96),smoothstep(-.55,.85,l))*.86;
  float gilt=line(abs(u.x)-.79,.047);
  c=mix(c, vec3(1.,.68,.34)*(.72+.36*r.x+.25*sin(23.*point.z)),gilt*.9);

  // A narrow champagne reflection crosses the glass on the way to the gallery.
  float beam=dot(point,vec3(.84,.53,.12))+4.6-travel*12.;
  c+=vec3(1.,.81,.5)*(.48*line(beam,.22)+.26*line(beam,.94))*(.5+.5*edge);

  float light=dot(c,vec3(.15,.62,.23));
  if(finish==1) c=vec3(light*1.54,light*.80,light*.31)+.24*c.r + vec3(.085,.018,.005);
  if(finish==2) c=vec3(.97,.97,1.28)*light*1.22+vec3(.08,.015,.2)*line(l+.4,.5);
  // Softbox glints follow the surface rather than the screen.
  c+=vec3(.49,.48,.45)*pow(max(0.,dot(r,normalize(vec3(-.62,.78,.23)))),65.);
  color=vec4(c,1.);
}`;

const model = document.querySelector(".model");
const canvas = model.querySelector("canvas");
const controls = document.querySelector(".controls");
const muted = () =>
  document.documentElement.classList.contains("motion-off") ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
const scenes = [
  { title: "Vertex", finish: "Jade", still: "compact/vertex.webp" },
  { title: "Orbit", finish: "Amber", still: "amber-orbit.webp", sky: "ember.webp" },
  { title: "Knot", finish: "Silver", still: "silver-knot.webp", sky: "polar.webp" },
];
const choices = document.querySelector(".landscapes");
const still = model.querySelector("img");
const skies = document.querySelectorAll(".sky");
let index = 0;
let setGeometry;
function loadSky(scene) {
  if (!scene.sky || scene.layers) return;
  scene.layers = Array.from(skies, (sky) => {
    const image = new Image();
    image.alt = "";
    image.decoding = "async";
    image.fetchPriority = "low";
    image.src = scene.sky;
    sky.append(image);
    return image;
  });
}
// One clock drives both the countdown ring and the scene change.
const hero = document.querySelector(".hero");
const ring = document.createElementNS("http://www.w3.org/2000/svg", "svg");
ring.setAttribute("viewBox", "0 0 40 40");
ring.setAttribute("aria-hidden", "true");
ring.innerHTML = '<circle cx="20" cy="20" r="17" pathLength="1"/>';
let cycle, warmup;
const toggleCycle = document.querySelector(".cycle-toggle");
let cyclePaused = !!navigator.connection?.saveData;
function setPaused(paused) {
  cyclePaused = paused;
  toggleCycle.classList.toggle("paused", cyclePaused);
  toggleCycle.setAttribute(
    "aria-label",
    cyclePaused ? "Resume automatic scene changes" : "Pause automatic scene changes",
  );
  scheduleScene();
}
toggleCycle.onclick = () => setPaused(!cyclePaused);
let onScreen = false;
let intersects = false,
  started = false;
let holding = false;
function scheduleScene() {
  clearTimeout(warmup);
  cycle?.cancel();
  ring.remove();
  toggleCycle.hidden = muted() || !ring.animate;
  if (
    !onScreen ||
    document.documentElement.classList.contains("entering") ||
    holding ||
    cyclePaused ||
    muted() ||
    document.hidden ||
    document.querySelector("dialog[open]")
  )
    return;
  if (!ring.animate) return;
  if (!navigator.connection?.saveData) warmNext();
  choices.children[index].append(ring);
  cycle = ring.firstChild.animate([{ strokeDashoffset: "1" }, { strokeDashoffset: "0" }], {
    duration: 10000,
    fill: "forwards",
  });
  cycle.onfinish = () => {
    if (cycle.playState === "finished") chooseScene((index + 1) % scenes.length, 1);
  };
}
new IntersectionObserver(
  ([entry]) => {
    intersects = entry.isIntersecting;
    onScreen = entry.intersectionRatio >= 0.5;
    start();
    scheduleScene();
  },
  { threshold: [0, 0.5] },
).observe(hero);
const dialogs = new MutationObserver(scheduleScene);
for (const dialog of document.querySelectorAll("dialog")) {
  dialogs.observe(dialog, { attributes: true, attributeFilter: ["open"] });
}
document.addEventListener("visibilitychange", scheduleScene);
document.addEventListener("motionchange", scheduleScene);
document.addEventListener("studioenter", scheduleScene);
hero.addEventListener("pointerdown", () => {
  holding = true;
  scheduleScene();
});
function releaseScene() {
  if (!holding) return;
  holding = false;
  scheduleScene();
}
window.addEventListener("pointerup", releaseScene);
window.addEventListener("pointercancel", releaseScene);
window.addEventListener("blur", releaseScene);
hero.addEventListener("keydown", scheduleScene);

function chooseScene(next, direction) {
  index = next;
  document.querySelector(".scene-name").textContent = choices.children[index].title;
  const scene = scenes[next];
  loadSky(scene);
  for (const item of scenes)
    item.layers?.forEach((layer) => layer.classList.toggle("selected", item === scene));
  document.documentElement.dataset.scene = next;
  for (const [i, button] of Array.from(choices.children).entries())
    button.setAttribute("aria-pressed", String(i === next));
  if (!model.classList.contains("active") && still.getAttribute("src") !== scene.still) still.src = scene.still;
  still.alt = scene.title + " sculpture in " + scene.finish.toLowerCase() + " glass";
  controls.querySelector("output").value = "0" + (next + 1) + " / 03";
  document.querySelector("#art-title").textContent = "0" + (next + 1) + " / " + scene.title;
  setGeometry?.(next, direction);
  scheduleScene();
}
choices.hidden = false;
for (const [i, button] of Array.from(choices.children).entries()) {
  button.onclick = () => {
    setPaused(true);
    if (i !== index) chooseScene(i, i > index ? 1 : -1);
  };
}
setPaused(cyclePaused);
chooseScene(0, 1);
// Fetch only the upcoming landscape, and only while the hero is in use.
function warmNext() {
  warmup = setTimeout(() => loadSky(scenes[(index + 1) % scenes.length]), 5500);
}
// Do not allocate a graphics context until motion is allowed.
function start() {
  if (started || !intersects || muted() || document.documentElement.classList.contains("entering")) return;
  started = true;
  document.removeEventListener("motionchange", start);
  document.removeEventListener("studioenter", start);
  try {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (gl) mount(gl);
  } catch (error) {
    console.warn("Using still artwork", error);
  }
}
document.addEventListener("motionchange", start);
document.addEventListener("studioenter", start, { once: true });

function mount(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  // 150 longitudinal segments, 64 sides plus the duplicated seam.
  // This stays below the 65,536 vertex limit of 16-bit indices.
  const indices = [];
  for (let i = 0; i < 150 * 65; i++) {
    if (i % 65 !== 64) indices.push(i, i + 1, i + 65, i + 65, i + 1, i + 66);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.frontFace(gl.CW);
  const travel = gl.getUniformLocation(program, "travel");
  const turn = gl.getUniformLocation(program, "turn");
  const shape = gl.getUniformLocation(program, "shape");
  const finish = gl.getUniformLocation(program, "finish");
  const reveal = gl.getUniformLocation(program, "reveal");
  const expand = document.querySelector(".expand");
  const viewer = document.querySelector("#viewer");
  const exhibit = model.parentElement;
  const stage = viewer.querySelector(".stage");
  const spin = viewer.querySelector(".spin");
  const finishes = viewer.querySelectorAll("[data-finish]");
  function autoRotate(on) {
    spin.setAttribute("aria-pressed", String(on));
    update();
  }
  spin.onclick = () => autoRotate(spin.getAttribute("aria-pressed") !== "true");
  let x = 0,
    y = 0,
    aimX = 0,
    aimY = 0,
    hoverX = 0,
    hoverY = 0;
  let drag,
    visible = false,
    frame = 0,
    last = 0;
  let material = index,
    current = index,
    transition = 0,
    direction = 1;
  // Touch screens already animate the whole model in motion.js.
  // Avoid a second, simultaneous WebGL animation until interaction.
  const coarse = matchMedia("(pointer:coarse)");
  if (!coarse.matches) {
    x = -0.73;
    y = 0.42;
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  // Drive the actual mesh with GSAP. The shader rests at zero without it.
  const arrival = gl.getUniformLocation(program, "arrival");
  const entry = { twist: 0 };
  if (!coarse.matches && window.gsap && !location.hash && scrollY < 30) {
    const intro = window.gsap
      .timeline({ onUpdate: update })
      .fromTo(entry, { twist: 1 }, { twist: -0.06, duration: 1.5, ease: "power2.out" })
      .to(entry, { twist: 0, duration: 0.8, ease: "sine.inOut" });
    const settle = () => intro.progress(1);
    hero.addEventListener("pointerdown", settle, { once: true });
    document.addEventListener("motionchange", settle, { once: true });
  }
  let journey = 0;
  const opening = document.querySelector(".opening");
  const progressOnPage = () => (viewer.open ? 0 : Math.max(0, Math.min(1, scrollY / opening.offsetHeight)));
  const limited = (navigator.deviceMemory ?? 8) <= 4 || navigator.connection?.saveData;
  // Use sustained frame times, not individual slow frames or long idle gaps.
  // Recovery is deliberately slower to avoid repeatedly resizing the buffer.
  let quality = 1,
    slow = 0,
    fast = 0;
  function adapt(interval) {
    slow = interval > 43 && interval < 175 ? slow + 1 : 0;
    fast = interval > 0 && interval < 24 ? fast + 1 : 0;
    if (slow === 8) {
      quality = Math.max(0.64, quality * 0.8);
      slow = 0;
    } else if (fast === 90) {
      quality = Math.min(1, quality + 0.12);
      fast = 0;
    }
  }
  function paint(now) {
    frame = 0;
    const active = !muted() && !gl.isContextLost();
    canvas.hidden = controls.hidden = expand.hidden = !active;
    model.classList.toggle("active", active);
    if (!active) {
      if (viewer.open) viewer.close();
      if (still.getAttribute("src") !== scenes[index].still) still.src = scenes[index].still;
    }
    if (!active || !visible || document.hidden) return;
    const spinning = viewer.open && spin.getAttribute("aria-pressed") === "true";
    if ((spinning || (coarse.matches && !drag)) && now - last < 31) {
      update();
      return;
    }
    adapt(now - last);
    // Bound fill rate on high-DPI touchscreens while retaining sharp glass edges.
    const pixelRatio = Math.min(devicePixelRatio, limited ? 1.25 : coarse.matches ? 1.35 : 2);
    const size = Math.round(
      quality * Math.min(limited ? 720 : coarse.matches ? 960 : 1280, canvas.clientWidth * pixelRatio),
    );
    if (size === 0) return;
    if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
    const dt = Math.min(64, now - last || 16);
    if (spinning) aimX += dt * 0.00052;
    last = now;
    const goal = progressOnPage();
    const amount = drag ? 1 : 1 - Math.exp(-dt / 145);
    journey += (goal - journey) * amount;
    if (Math.abs(goal - journey) < 0.0006) journey = goal;
    const targetX = aimX + hoverX + 1.12 * journey;
    const targetY = aimY + hoverY + 1.38 * journey;
    x += (targetX - x) * amount;
    y += (targetY - y) * amount;
    const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.001;
    if (!moving) {
      x = targetX;
      y = targetY;
    }

    // Exchange meshes only at the midpoint, when both have folded away.
    const progress = transition ? Math.max(0, Math.min(1, (now - transition) / 620)) : 1;
    if (progress >= 0.5) current = index;
    const tilt = progress < 0.5 ? progress * 2 : (progress - 1) * 2;
    gl.viewport(0, 0, size, size);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(arrival, entry.twist);
    gl.uniform1f(travel, journey);
    gl.uniform1i(shape, current);
    gl.uniform1i(finish, material);
    gl.uniform1f(reveal, 1 - Math.pow(tilt, 4));
    gl.uniform2f(turn, x + direction * 1.85 * tilt * tilt * tilt, y);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    if (spinning || moving || journey !== goal || progress < 1) update();
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  new ResizeObserver(update).observe(canvas);
  addEventListener(
    "scroll",
    () => {
      if (visible && !viewer.open && !muted()) update();
    },
    { passive: true },
  );
  document.addEventListener("motionchange", update);
  document.addEventListener("visibilitychange", update);
  canvas.addEventListener("webglcontextlost", update);
  // Keep the current sculpture selected while someone is inspecting it.
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    if (viewer.open) autoRotate(false);
    else setPaused(true);
    canvas.setPointerCapture(e.pointerId);
    hoverX = hoverY = 0;
    drag = [e.clientX, e.clientY, x - 1.12 * journey, y - 1.38 * journey];
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    if (drag) {
      aimX = drag[2] + (e.clientX - drag[0]) * 0.009;
      aimY = drag[3] + (e.clientY - drag[1]) * 0.009;
    } else if (e.pointerType === "mouse") {
      hoverX = (e.offsetX / canvas.clientWidth - 0.5) * 0.44;
      hoverY = (e.offsetY / canvas.clientHeight - 0.5) * 0.35;
    }
    update();
  };
  canvas.onpointerleave = () => {
    hoverX = hoverY = 0;
    update();
  };

  function setFinish(next) {
    material = next;
    finishes.forEach((b, i) => b.setAttribute("aria-pressed", String(i === next)));
    update();
  }
  setFinish(index);
  setGeometry = (next, sign) => {
    direction = sign;
    aimX = aimY = hoverX = hoverY = 0;
    transition = performance.now();
    setFinish(next);
  };
  controls.querySelectorAll("button").forEach((button, i) => {
    button.onclick = () => {
      setPaused(true);
      const sign = i ? 1 : -1;
      chooseScene((index + sign + scenes.length) % scenes.length, sign);
    };
    button.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        setPaused(true);
        aimX += e.key === "ArrowLeft" ? -0.25 : e.key === "ArrowRight" ? 0.25 : 0;
        aimY += e.key === "ArrowUp" ? -0.25 : e.key === "ArrowDown" ? 0.25 : 0;
        update();
      }
    };
  });
  // Reparent the same canvas so opening the viewer costs no second context.
  expand.onclick = () => {
    stage.append(model, controls);
    viewer.showModal();
    update();
  };
  viewer.querySelector(".exit").onclick = () => viewer.close();
  viewer.onclose = () => {
    setFinish(index);
    autoRotate(false);
    exhibit.prepend(model);
    exhibit.append(controls);
    if (!expand.hidden) expand.focus({ preventScroll: true });
    update();
  };
  finishes.forEach((button, i) => (button.onclick = () => setFinish(i)));
}
