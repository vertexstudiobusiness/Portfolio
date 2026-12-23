// Three closed meshes share a camera, an adaptive drawing buffer and a lighting rig.
const vertex = `#version 300 es
uniform vec2 turn;
uniform int shape;
uniform float reveal;
uniform float travel;
out vec3 point;
out vec2 uv;
out vec3 normal;
out float phase;
const float tau=6.2831853;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

vec3 position(float t,float side){
  vec2 s=vec2(cos(tau*side),sin(tau*side));
  vec2 profile=s/pow(pow(abs(s.x),10.)+pow(abs(s.y),10.),.1);
  float w=profile.x, d=profile.y;

  float a=tau*t;
  vec3 p;
  if(shape==0){
    // A smooth trefoil. Transport an elliptical cross section around its
    // tangent and flute the surface across the direction of travel.
    vec3 center=vec3(sin(a)+2.*sin(2.*a),cos(a)-2.*cos(2.*a),-1.04*sin(3.*a));
    vec3 axis=normalize(vec3(cos(a)+4.*cos(2.*a),-sin(a)+4.*sin(2.*a),-3.12*cos(3.*a)));
    vec3 b=normalize(cross(axis,vec3(0,0,1)));
    float flute=1.+.007*cos(120.*a);
    p=.94*center+flute*(b*s.x*.73+cross(b,axis)*s.y*.86);
    p.y+=.33;
    p.xy=rot(.54)*p.xy;
    profile=s;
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
  uv=profile;
  p.yz=rot(turn.y-.14)*p.yz;
  p.xz=rot(turn.x+.18)*p.xz;
  // A small scroll-linked turn preserves the silhouette.
  p.xy=rot(-.24+travel*.23)*p.xy;
  return p;
}
void main(){
  float t=float(gl_VertexID/65)/576.;
  float side=float(gl_VertexID%65)/64.;
  vec3 along=position(t+.001,side)-position(t-.001,side);
  vec3 across=position(t,side+.001)-position(t,side-.001);
  normal=normalize(cross(along,across));
  phase=shape==0?t*120.:side*40.;
  vec3 p=position(t,side);
  point=p;
  float scale=1.-.06*smoothstep(.08,.8,length(turn));
  gl_Position=vec4(p.xy/3.86*scale*reveal,-p.z*.16,1.-.032*p.z);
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
  n=normalize(n+tangent*.105*groove*aa);
  vec3 r=reflect(normalize(.032*point-vec3(0,0,1)),n);
  float ndv=abs(n.z);
  float edge=pow(1.-ndv,2.);
  float l=dot(r,normalize(vec3(-.7,.84,.26)));
  float h=dot(r,normalize(vec3(.23,.93,-.33)));
  float b=dot(r,normalize(vec3(.95,.15,.24)));

  float cavity=clamp(.83+point.z*.21+u.x*.14,.19,1.);
  vec3 c=vec3(.004,.041,.055)+vec3(.008,.21,.22)*(.5+.5*r.y);
  c+=vec3(.015,.54,.49)*(line(l-.33,.5)*.64+line(h+.74,.21));
  c*=.91+.09*cos(f*6.2831853);
  c+=vec3(.1,.64,.66)*line(l-.36,.19);
  c+=vec3(.46,.96,.95)*(line(l-.45,.047)+line(h+.83,.055)+.6*line(b-.68,.06));
  c+=vec3(1.,.65,.29)*(line(b+.8,.085)+.8*line(l+.7,.027));
  c+=vec3(.5,1.,.95)*edge;
  c+=vec3(.27,.83,.77)*line(f-.44,.16)*aa*(.34+abs(r.y)*.51);
  // Light transmitted through the back lip and the warm studio floor.
  c+=vec3(.58,.88,.75)*(.48+.44*r.z)*line(h-.15,.52);
  c+=vec3(.79,.55,.21)*line(l+.32,.11)*(.6+.4*sin(point.x));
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
  c=mix(c,vec3(.73,.95,.86),.12+.21*line(r.z-.25,.72));
  c*=vec3(.94,.91,.84);
  color=vec4(c,1.);
}`;

const model = document.querySelector(".model");
const canvas = model.querySelector("canvas");
const controls = document.querySelector(".controls");
const muted = () =>
  document.documentElement.classList.contains("motion-off") ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
const scenes = [
  { title: "Vertex", finish: "Jade", still: "compact/glass.webp" },
  { title: "Orbit", finish: "Amber", still: "amber-orbit.webp" },
  { title: "Knot", finish: "Silver", still: "silver-knot.webp" },
];
const choices = document.querySelector(".landscapes");
const still = model.querySelector("img");
let index = 0;
let setGeometry;
const hero = document.querySelector(".hero");
// One clock drives both the countdown ring and the scene change.
const ring = document.createElementNS("http://www.w3.org/2000/svg", "svg");
ring.setAttribute("viewBox", "0 0 40 40");
ring.setAttribute("aria-hidden", "true");
ring.innerHTML = '<circle cx="20" cy="20" r="17" pathLength="1"/>';
let cycle;
const toggleCycle = document.querySelector(".cycle-toggle");
let cyclePaused = true;
function setPaused(paused) {
  cyclePaused = paused;
  toggleCycle.classList.toggle("paused", cyclePaused);
  toggleCycle.setAttribute(
    "aria-label",
    cyclePaused ? "Start automatic scene changes" : "Pause automatic scene changes",
  );
  scheduleScene();
}
toggleCycle.onclick = () => setPaused(!cyclePaused);
let onScreen = false;
let intersects = false,
  started = false;
let holding = false;
function scheduleScene() {

  cycle?.cancel();
  ring.remove();
  toggleCycle.hidden = muted() || !ring.animate;
  if (
    !onScreen ||
    holding ||
    cyclePaused ||
    muted() ||
    document.hidden ||
    document.querySelector("dialog[open]")
  )
    return;
  if (!ring.animate) return;

  choices.children[index].append(ring);
  cycle = ring.firstChild.animate([{ strokeDashoffset: "1" }, { strokeDashoffset: "0" }], {
    duration: 10000,
    fill: "forwards",
  });
  cycle.onfinish = () => {
    if (cycle.playState === "finished") chooseScene((index + 1) % scenes.length, 1);
  };
}
if (window.IntersectionObserver && window.ResizeObserver) new IntersectionObserver(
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
  document.documentElement.dataset.scene = next;
  for (const [i, button] of Array.from(choices.children).entries())
    button.setAttribute("aria-pressed", String(i === next));
  if (!model.classList.contains("active")) still.src = scene.still;
  still.alt = scene.title + " sculpture in " + scene.finish.toLowerCase() + " glass";
  controls.querySelector("output").value = "0" + (next + 1) + " / 03";
  document.querySelector("#art-title").textContent = "0" + (next + 1) + " / " + scene.title;
  setGeometry?.(next, direction);
  scheduleScene();
}
choices.hidden = false;
for (const [i, button] of Array.from(choices.children).entries()) {
  button.onclick = () => {
    if (i !== index) chooseScene(i, i > index ? 1 : -1);
  };
}
setPaused(cyclePaused);
chooseScene(0, 1);
// Do not allocate a graphics context until motion is allowed.
function start() {
  if (started || !intersects || muted()) return;
  started = true;
  document.removeEventListener("motionchange", start);

  try {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (gl) mount(gl);
  } catch (error) {
    console.warn("Using still artwork", error);
  }
}
document.addEventListener("motionchange", start);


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
  // 576 longitudinal segments, 64 sides plus the duplicated seam.
  // This stays below the 65,536 vertex limit of 16-bit indices.
  const indices = [];
  for (let i = 0; i < 576 * 65; i++) {
    if (i % 65 !== 64) indices.push(i, i + 1, i + 65, i + 65, i + 1, i + 66);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  // Twisted ribbon profiles expose both orientations. Depth testing selects the front surface.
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
  // Give the opening a small turn, then let the scene come to rest.
  x = -0.19;
  y = 0.14;
  function update() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  let journey = 0;
  const opening = document.querySelector(".opening");
  const progressOnPage = () => (viewer.open ? 0 : Math.max(0, Math.min(1, scrollY / opening.offsetHeight)));
  const limited = (navigator.deviceMemory ?? 8) <= 4 || navigator.connection?.saveData;
  const coarse = matchMedia("(pointer:coarse)");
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
    document.querySelector(".scene-dock").hidden = !active;
    model.classList.toggle("active", active);
    if (!active) {
      if (viewer.open) viewer.close();
      if (still.getAttribute("src") !== scenes[index].still) still.src = scenes[index].still;
    }
    if (!active || !visible || document.hidden) return;
    const spinning = viewer.open && spin.getAttribute("aria-pressed") === "true";
    if (spinning && now - last < 32) {
      update();
      return;
    }
    adapt(now - last);
    // Bound fill rate on high-DPI touchscreens while retaining sharp glass edges.
    const pixelRatio = Math.min(devicePixelRatio, limited ? 1.25 : coarse.matches ? 1.6 : 2);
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
    const targetX = aimX + hoverX + .24 * journey;
    const targetY = aimY + hoverY + .14 * journey;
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
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    if (viewer.open) autoRotate(false);
    canvas.setPointerCapture(e.pointerId);
    hoverX = hoverY = 0;
    drag = [e.clientX, e.clientY, x - .24 * journey, y - .14 * journey];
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
  canvas.onkeydown = event => {
    if (event.key === "Home") {
      aimX = aimY = hoverX = hoverY = 0;
    } else if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) {
      aimX += event.key === "ArrowLeft" ? -.2 : event.key === "ArrowRight" ? .2 : 0;
      aimY += event.key === "ArrowUp" ? -.2 : event.key === "ArrowDown" ? .2 : 0;
    } else return;
    event.preventDefault();
    autoRotate(false);
  };
  controls.querySelectorAll("button").forEach((button, i) => {
    button.onclick = () => {
      const sign = i ? 1 : -1;
      chooseScene((index + sign + scenes.length) % scenes.length, sign);
    };
    button.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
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
