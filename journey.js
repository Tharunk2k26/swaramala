// An animated 3D journey through India behind the page. One small world per <section data-place>; the next one opens
// through a growing Mughal arch as you scroll. Animals, lotus and temple are CC BY models (credited in the footer);
// everything else is built here.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Water } from "three/addons/objects/Water.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const calm = matchMedia("(prefers-reduced-motion:reduce)").matches; // then nothing moves by itself, not even the camera
let stale = 9; // frames still to draw while nothing moves
const { PI, sin, cos, abs, min, max, floor } = Math, TAU = PI * 2;
let seed = 7;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const V = (x, y, z) => new T.Vector3(x, y, z);

// ---------- noise and textures
const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
function noise(x, y) {
  const i = floor(x), j = floor(y), u = ease(x - i), v = ease(y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const fbm = (x, y, n = 5) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a /= 2; } return s; };
function paint(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 16;
  return t;
}
const FINE = innerWidth < 900 ? 2 : 3; // textures are drawn on a 256 grid, this many pixels to a unit
let specks; // light and dark specks and stains, painted once and laid over every stone, soil and wood at the strength it needs
const speckle = () => { if (specks) return specks; const w = 256, h = 256; specks = document.createElement("canvas"); specks.width = specks.height = 256 * FINE; const g = specks.getContext("2d"); g.scale(FINE, FINE);
  for (let i = 0; i < 90; i++) { const x = rnd(w), y = rnd(h), r = rnd(14, 46), k = rnd(-1, 1), c = k > 0 ? "255,255,255" : "0,0,0"; for (const [X, Y] of [[x, y], [x - w, y], [x + w, y], [x, y - h], [x, y + h]]) { if (X < -r || Y < -r || X > w + r || Y > h + r) continue; const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(${c},${abs(k) * .4})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); } }
  for (let i = 0; i < 15000; i++) { const d = rnd(-1, 1), z = rnd(.35, i % 9 ? 1.1 : 2.4); g.fillStyle = d > 0 ? `rgba(255,255,255,${d})` : `rgba(0,0,0,${-d})`; g.fillRect(rnd(w), rnd(h), z * rnd(1, 1.8), z); } return specks; };
const grain = (color, spread, rx, ry, more) => paint(256 * FINE, 256 * FINE, g => { g.scale(FINE, FINE); g.fillStyle = color; g.fillRect(0, 0, 256, 256); g.globalAlpha = spread; g.drawImage(speckle(), 0, 0, 256, 256); g.globalAlpha = 1; more?.(g, 256, 256); }, rx, ry);
const blocks = (g, w, h) => { for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32 - 64; x < w; x += 64) { const k = hash(((x + w) % w) + 3, y); g.fillStyle = k > .5 ? `rgba(255,240,215,${(k - .5) * .26})` : `rgba(50,15,0,${(.5 - k) * .34})`; g.fillRect(x, y, 64, 32); g.fillStyle = "rgba(255,240,220,.22)"; g.fillRect(x + 1, y + 1.2, 62, .9); g.fillRect(x + 1, y + 1, .8, 30); g.fillStyle = "rgba(35,10,0,.5)"; g.fillRect(x, y - .7, 64, 1.5); g.fillRect(x - .7, y, 1.5, 32); } };
// a creeper of leaves and flowers, the way marble is inlaid with coloured stone
const creeper = (g, w, h, line, leaf, bloom, n = 2) => { for (let c = 0; c < n; c++) { const x0 = (c + .5) * w / n, at = y => x0 + sin(y / h * TAU * 2) * w / n * .24; g.strokeStyle = line; g.lineWidth = 1.5; g.beginPath(); for (let y = 0; y <= h; y += 2) g.lineTo(at(y), y); g.stroke();
  for (let y = 0; y < h; y += h / 24) { const q = (y / (h / 24)) % 2 ? 1 : -1; g.save(); g.translate(at(y), y); g.rotate(q * 1.05); g.fillStyle = leaf; g.beginPath(); g.ellipse(q * 7, 0, 6.5, 2.4, 0, 0, TAU); g.fill(); g.restore(); } for (let k = 0; k < 4; k++) { const y = (k + .5) * h / 4, x = at(y) + (k % 2 ? 1 : -1) * w / n * .23; for (let i = 0; i < 6; i++) { g.save(); g.translate(x, y); g.rotate(i / 6 * TAU); g.fillStyle = bloom; g.beginPath(); g.ellipse(0, -5.5, 2.6, 4.6, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = line; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); } } };
// a pierced stone screen
const jali = (stone, gap) => paint(256, 256, (g, w, h) => { g.fillStyle = gap; g.fillRect(0, 0, w, h); g.strokeStyle = stone; g.lineWidth = 9; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(x + 32 + cos(i / 6 * TAU) * 23, y + 32 + sin(i / 6 * TAU) * 23); g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 32 + cos(i / 6 * TAU) * 23, y + 32 + sin(i / 6 * TAU) * 23); g.lineTo(x + 32 + cos(i / 6 * TAU) * 50, y + 32 + sin(i / 6 * TAU) * 50); g.stroke(); } } });
const std = (o) => new T.MeshStandardMaterial({ roughness: .8, ...o });
const rock = (map, tile, o) => { map.repeat.set(1, 1); const m = std({ map, bumpMap: map, bumpScale: 2.2, ...o }); m.userData.tile = tile; return m; }; // stone that shows the same size of block on every wall, `tile` metres to a pattern
let puffTex;
const puff = () => puffTex ||= paint(256, 256, (g, w) => { for (let i = 0; i < 46; i++) { const a = rnd(TAU), d = rnd(62), r = rnd(26, 62), x = w / 2 + cos(a) * d, y = w / 2 + sin(a) * d * .55, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(255,255,255,.13)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, w, w); } });
const ripples = (() => { // a tileable map of small waves
  const n = 256, d = new Uint8Array(n * n * 4), waves = [...Array(26)].map(() => [floor(rnd(-9, 10)), floor(rnd(-9, 10)), rnd(TAU), rnd(.3, 1)]).map(([i, j, p, s]) => [i, j, Float32Array.from({ length: n }, (_, k) => cos(k / n * TAU + p) * s)]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 0, b = 0;
    for (const [i, j, wave] of waves) { const c = wave[(x * i + y * j) & 255]; a += c * i; b += c * j; }
    const k = (y * n + x) * 4; d[k] = 128 + a * 1.5; d[k + 1] = 128 + b * 1.5; d[k + 2] = 255; d[k + 3] = 255;
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
})();

// ---------- shared pieces
const canvas = document.getElementById("world");
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
{ // Without a real graphics chip the page stays as text on its plain background. Drawn in software, the scenes would hang it,
  // and Google's crawler gave up on it.
  const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
  if (/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) throw Error("No graphics chip, so no 3D scenes");
}
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
let pmrem = new T.PMREMGenerator(renderer);

function sky({ top, mid, low, sun, glow, clouds = .5, stars = 0, disc = 1 }) {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(top) }, mid: { value: new T.Color(mid) }, low: { value: new T.Color(low) }, glow: { value: new T.Color(glow) }, sun: { value: sun.clone().normalize() }, k: { value: new T.Vector3(clouds, stars, disc) }, t: { value: 0 } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, glow, sun, k; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float f(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.1 + 3.; a *= .5; } return s; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), s = max(dot(v, sun), 0.);
        vec3 c = mix(low, mid, smoothstep(0., .22, y)); c = mix(c, top, smoothstep(.12, .7, y));
        c += glow * (pow(s, 5.) * .22 + pow(s, 40.) * .35 + smoothstep(.9990, .9995, s) * 2.4 * k.z);
        vec2 p = v.xz / (y + .16) * vec2(1.1, 2.4); float q = smoothstep(.48, .85, f(p + t * .006)) * smoothstep(.02, .2, y) * k.x;
        c = mix(c, mix(low, glow, .35) * 1.15, q);
        c += k.y * step(.9975, h(floor(v.xy * 620.) + floor(v.z * 620.))) * smoothstep(.05, .4, y);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(new T.SphereGeometry(1500, 32, 24), m); mesh.renderOrder = -9; mesh.frustumCulled = false;
  return mesh;
}
// a scene with sky, light that matches it, and shadows over `reach` metres
function world(o) {
  const s = new T.Scene(), dome = sky(o), sun = new T.DirectionalLight(o.light || o.glow, o.power ?? 3.2);
  const probe = new T.Scene(); probe.add(sky({ ...o, disc: 0 })); s.environment = pmrem.fromScene(probe, 0, 1, 2000).texture; s.environmentIntensity = o.ambient ?? .75;
  s.add(dome); s.fog = new T.Fog(o.fog || o.low, ...(o.haze || [80, 900]));
  sun.position.copy(o.from || o.sun).normalize().multiplyScalar(o.reach * 2.4); sun.castShadow = true; sun.shadow.mapSize.setScalar(innerWidth < 900 ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05 * o.reach / 40;
  Object.assign(sun.shadow.camera, { left: -o.reach, right: o.reach, top: o.reach, bottom: -o.reach, near: 1, far: o.reach * 6 }); s.add(sun);
  s.userData = { dome, sun };
  return s;
}
function add(parent, geo, mat, x = 0, y = 0, z = 0, ry = 0, s = 1) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function wrap(g, tile) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0);
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); n.crossVectors(b, c); const x = abs(n.x), y = abs(n.y), z = abs(n.z); for (let j = i; j < i + 3; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j); uv[j * 2] = (y > x && y > z ? X : x > z ? Z : X) / tile; uv[j * 2 + 1] = (y > x && y > z ? Z : Y) / tile; } }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
}
// many small meshes become one per material, so a palace costs a few draw calls
function bake(group) {
  const by = new Map(); group.updateMatrixWorld(true);
  group.traverse(m => { if (!m.isMesh) return; let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k); g.applyMatrix4(m.matrixWorld); if (m.material.userData.tile) wrap(g, m.material.userData.tile); by.set(m.material, [...(by.get(m.material) || []), g]); });
  const out = new T.Group();
  for (const [mat, list] of by) add(out, mergeGeometries(list), mat);
  return out;
}
const box = (w, h, d) => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const lathe = (pts, n = 48) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(pts.length * 6).map(p => (p.x = max(p.x, .0001), p)), n);
const ARCH = (p, w, h, y = 0) => { p.moveTo(-w / 2, y); p.lineTo(-w / 2, y + h * .6); p.bezierCurveTo(-w / 2, y + h * .82, -w * .2, y + h * .9, 0, y + h); p.bezierCurveTo(w * .2, y + h * .9, w / 2, y + h * .82, w / 2, y + h * .6); p.lineTo(w / 2, y); p.lineTo(-w / 2, y); return p; };
const slab = (shape, d, fine = 10) => { const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: fine }); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 8, u.getY(i) / 8); return g; };
const frame = (w, h, aw, ah, d, y = 0) => { const s = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new T.Vector2(...p))); s.holes.push(ARCH(new T.Path(), aw, ah, y)); return slab(s, d); };
const arch = (w, h) => new T.ShapeGeometry(ARCH(new T.Shape(), w, h), 10);
const dome = (r, n = 40) => lathe([[r * .9, 0], [r * 1.02, r * .3], [r * 1.05, r * .62], [r * .94, r * 1.05], [r * .68, r * 1.48], [r * .32, r * 1.85], [r * .09, r * 2.08], [0, r * 2.2]], n);
const spire = s => lathe([[0, 0], [.5 * s, .1 * s], [.18 * s, .6 * s], [.55 * s, 1.2 * s], [.16 * s, 1.9 * s], [.34 * s, 2.4 * s], [.08 * s, 3 * s], [0, 4.6 * s]], 12);
function chhatri(g, r, h, stone, roof, gold, x, y, z) {
  const c = new T.Group(); c.position.set(x, y, z); g.add(c);
  add(c, new T.CylinderGeometry(r * 1.15, r * 1.15, h * .08, 8).translate(0, h * .04, 0), stone);
  for (let i = 0; i < 8; i++) add(c, new T.CylinderGeometry(r * .09, r * .11, h, 8).translate(0, h / 2, 0), stone, cos(i / 8 * TAU) * r * .92, 0, sin(i / 8 * TAU) * r * .92);
  add(c, new T.CylinderGeometry(r * 1.02, r * 1.02, h * .16, 16).translate(0, h * 1.0, 0), stone);
  add(c, new T.CylinderGeometry(r * 1.05, r * 1.5, h * .1, 16).translate(0, h * 1.02, 0), stone);
  add(c, dome(r * .98, 28), roof, 0, h * 1.08); add(c, spire(r * .22), gold, 0, h * 1.08 + r * 2.1);
  return c;
}
// a tube whose thickness changes along the way: [x, y, z, radius]
function loft(pts, n = 60, m = 20) {
  const curve = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), radii = new T.SplineCurve(pts.map((p, i) => new T.Vector2(i, p[3]))), f = curve.computeFrenetFrames(n), pos = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) { const c = curve.getPoint(i / n), r = max(.001, radii.getPoint(i / n).y); for (let j = 0; j <= m; j++) { const a = j / m * TAU, p = c.clone().addScaledVector(f.normals[i], cos(a) * r).addScaledVector(f.binormals[i], sin(a) * r); pos.push(p.x, p.y, p.z); uv.push(j / m, i / n); if (i < n && j < m) { const k = i * (m + 1) + j; ix.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const clock = { value: 0 }; // seconds, shared by every shader below
// thousands of blades of grass that bend in the wind; `run` moves them past a walking animal
function grass(n, w, d, h, colors, run = { value: 0 }, clear = () => false) {
  colors = colors.map(c => new T.Color(c)); // once, not for every blade
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-.018, 0, 0, .018, 0, 0, -.013, .5, .04, .013, .5, .04, 0, 1, .16], 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Array(5).fill([0, 1, .3]).flat(), 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const m = std({ side: T.DoubleSide, roughness: 1 }), mesh = new T.InstancedMesh(g, m, n), o = new T.Object3D(), c = new T.Color();
  m.onBeforeCompile = s => { s.uniforms.clock = clock; s.uniforms.run = run; s.vertexShader = "uniform float clock, run;\n" + s.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); float hw = ${(w / 2).toFixed(1)};
    float ox = instanceMatrix[3].x; mvPosition.x += mod(ox - run + hw, hw * 2.) - hw - ox; // the whole blade wraps, never half of it
    float bend = position.y * position.y * ${h.toFixed(2)}; mvPosition.x += bend * (.22 * sin(clock * 1.7 + mvPosition.x * .35 + mvPosition.z * .5) + .08 * sin(clock * 4.3 + mvPosition.z * 3.)); mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`)
    .replace("#include <color_vertex>", "#include <color_vertex>\n vColor *= .5 + .7 * position.y;"); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;"); };
  m.customProgramCacheKey = () => `grass ${w} ${h}`; // the size is written into the shader
  for (let i = 0; i < n; i++) { do { o.position.set(rnd(-w / 2, w / 2), 0, rnd(-d / 2, d / 2)); } while (clear(o.position)); const k = h * rnd(.5, 1.25); o.scale.set(rnd(.7, 1.6) * h ** .5, k, k); o.rotation.y = rnd(TAU); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, colors[floor(rnd(colors.length))]); }
  mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}
// leaves on clusters [x, y, z, radius, how many]: each card is a sprig cut out of a painted picture, round a dark heart
const sprigs = {};
const sprig = narrow => sprigs[narrow] ||= (() => { const t = paint(256, 256, (g, w, h) => {
  const leaf = (x, y, a, l, b) => { g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(-l * b, 0, l * b, 0), v = floor(rnd(160, 215)); q.addColorStop(0, `rgb(${v - 45},${v - 45},${v - 45})`); q.addColorStop(.5, `rgb(${v},${v},${v})`); q.addColorStop(1, `rgb(${v + 38},${v + 38},${v + 38})`); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-l * b * 1.5, -l * .3, -l * b, -l * .8, 0, -l); g.bezierCurveTo(l * b, -l * .8, l * b * 1.5, -l * .3, 0, 0); g.fill(); g.strokeStyle = "rgba(245,245,225,.55)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .9); g.stroke(); g.restore(); };
  g.strokeStyle = "#8a7a60"; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + 10, h / 2, w / 2, 40); g.stroke();
  for (let i = 0; i < 13; i++) { const y = h - 14 - i * 15.5, q = i % 2 ? 1 : -1; leaf(w / 2 + 4, y, q * rnd(.75, 1.25), rnd(78, 104) * (1 - i * .02), narrow ? .13 : .24); } leaf(w / 2, 74, 0, 72, narrow ? .13 : .24);
}); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; })();
function leaves(clusters, size, colors, { narrow = false, heart = "#1d3016", flat = .78 } = {}) {
  colors = colors.map(c => new T.Color(c));
  const g = new T.PlaneGeometry(1.9, 1.9, 1, 2).translate(0, .8, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, -.16 * q.getY(i) ** 2); g.computeVertexNormals();
  const soft = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;"); }; m.customProgramCacheKey = () => "leaf"; return m; }; // both faces of a leaf are lit from the outside of the tree
  const n = clusters.reduce((s, c) => s + c[4], 0), mesh = new T.InstancedMesh(g, soft(std({ side: T.DoubleSide, roughness: .75, map: sprig(narrow), alphaTest: .42 })), n), o = new T.Object3D(), c = new T.Color(), out = new T.Group(); let i = 0;
  const blob = new T.IcosahedronGeometry(1, 2), b = blob.attributes.position; for (let j = 0; j < b.count; j++) { const v = V(0, 0, 0).fromBufferAttribute(b, j), k = .8 + .3 * noise(v.x * 2 + 9, v.y * 2 + v.z * 3 + 9); b.setXYZ(j, v.x * k, v.y * k, v.z * k); } blob.computeVertexNormals();
  const hearts = new T.InstancedMesh(blob, std({ color: heart, roughness: 1 }), clusters.length);
  clusters.forEach(([x, y, z, r, k], a) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.set(r * .8, r * .8 * flat, r * .8); o.updateMatrix(); hearts.setMatrixAt(a, o.matrix);
    for (let j = 0; j < k; j++) { const v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), d = r * (.72 + .3 * noise(v.x * 2.2 + a * 3, v.y * 2.2 + v.z * 2.2 + 5)) * rnd(.86, 1.04); o.position.set(x + v.x * d, y + v.y * d * flat, z + v.z * d); o.lookAt(o.position.x + v.x * 9 + rnd(-4, 4), o.position.y + v.y * 9 + rnd(-1, 6), o.position.z + v.z * 9 + rnd(-4, 4)); o.rotateZ(rnd(TAU)); o.scale.setScalar(size * rnd(.7, 1.35)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i++, c.copy(colors[floor(rnd(colors.length))]).multiplyScalar(1.15 * (.45 + .75 * (v.y * .5 + .5)))); } });
  for (const m of [mesh, hearts]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; out.add(m); } return out;
}
// a trunk that forks, ending at each cluster of leaves
function trunk(parent, mat, x, z, h, r, tips) { const top = V(x + rnd(-.1, .1) * h * .3, h * .62, z); add(parent, loft([[x, -.2, z, r * 1.7], [x, h * .07, z, r * 1.1], [mix(x, top.x, .5), h * .35, z, r * .85], [top.x, top.y, z, r * .7]], 14, 10), mat); for (const [a, b, c] of tips) add(parent, loft([[top.x, top.y - .05 * h, z, r * .62], [mix(top.x, a, .45), mix(top.y, b, .6), mix(z, c, .4), r * .36], [a, b, c, r * .12]], 8, 7), mat); }
function lake(w, d, sun, o = {}) {
  const m = new Water(new T.PlaneGeometry(w, d), { textureWidth: 512, textureHeight: 512, waterNormals: ripples, sunDirection: sun.clone().normalize(), sunColor: o.shine ?? 0xffe2b0, waterColor: o.color ?? 0x1c3a3a, distortionScale: o.rough ?? 1.5, fog: true });
  m.rotation.x = -PI / 2; m.material.uniforms.size.value = o.size ?? 5; m.onTick = t => { m.material.uniforms.time.value = t * (o.speed ?? .35); }; return m;
}
function mist(s, n, spot, size, color, opacity) {
  const list = [...Array(n)].map(() => { const m = new T.Sprite(new T.SpriteMaterial({ map: puff(), color, opacity: opacity * rnd(.5, 1), transparent: true, depthWrite: false })); m.position.copy(spot()); const k = size * rnd(.6, 1.5); m.scale.set(k * 2.2, k, 1); m.userData = { x: m.position.x, v: rnd(.2, .7), p: rnd(TAU) }; s.add(m); return m; });
  return t => list.forEach(m => { m.position.x = m.userData.x + sin(t * .05 * m.userData.v + m.userData.p) * size * .8; });
}
function birds(s, n, centre, spread, size, color) {
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, .02, .62, .07, 0, .2, -.07, 0, .2, .07, 0, .2, .05, 0, -.3, -.07, 0, .2, -.07, 0, .2, .05, 0, -.3, -.05, 0, -.3, -.05, 0, -.3, .05, 0, -.3, .14, 0, -.62, -.05, 0, -.3, .14, 0, -.62, -.14, 0, -.62, ...[1, -1].flatMap(q => [q * .05, 0, .26, q * .62, 0, .3, q * .05, 0, -.14, q * .05, 0, -.14, q * .62, 0, .3, q * .58, 0, -.02, q * .62, 0, .3, q * 1.3, 0, -.12, q * .58, 0, -.02])], 3));
  const m = new T.MeshBasicMaterial({ color, side: T.DoubleSide }); m.onBeforeCompile = q => { q.uniforms.clock = clock; q.vertexShader = "uniform float clock;\n" + q.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; float wing = abs(position.x), beat = clock * 7. + float(gl_InstanceID) * 2.1, glide = smoothstep(-.2, .5, sin(clock * .6 + float(gl_InstanceID)));  transformed.y += wing * mix(.16, .62 * sin(beat - wing * .7), glide);"); };
  const mesh = new T.InstancedMesh(g, m, n), o = new T.Object3D(), all = [...Array(n)].map(() => [rnd(TAU), rnd(.4, 1), rnd(-1, 1), rnd(.8, 1.2)]); mesh.frustumCulled = false; s.add(mesh);
  return t => { all.forEach(([a, r, y, k], i) => { const q = a * .25 + t * .09 * k; o.position.set(centre.x + cos(q) * spread * r * 1.6, centre.y + y * spread * .16 + sin(t * .5 + a) * 1.5, centre.z + sin(q) * spread * r * .7); o.rotation.set(0, -q, 0); o.scale.setScalar(size * k); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
}
// falling flower petals or rain
function falling(s, n, area, color, size, speed) {
  const g = new T.SphereGeometry(size * .62, 7, 3, 0, TAU, 0, .95).translate(0, -size * .45, 0).scale(1, .8, .62); g.translate(size * .3, 0, 0); const mesh = new T.InstancedMesh(g, std({ side: T.DoubleSide, roughness: .6, emissive: color[0], emissiveIntensity: .12 }), n), o = new T.Object3D(), c = new T.Color(), all = [...Array(n)].map(() => [rnd(-1, 1) * area.x, rnd(area.y), rnd(-1, 1) * area.z, rnd(TAU), rnd(.6, 1.4)]);
  all.forEach((_, i) => mesh.setColorAt(i, c.set(color[i % color.length]))); mesh.frustumCulled = false; s.add(mesh);
  return t => { all.forEach(([x, y, z, a, k], i) => { o.position.set(x + sin(t * .7 + a) * .6, ((y - t * speed * k) % area.y + area.y) % area.y, z + cos(t * .5 + a) * .5); o.rotation.set(t * k + a, t * .8 * k, a); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
}

// ---------- ready-made models
const files = {};
function model(name) {
  return files[name] ||= (async () => {
    const { glb } = await (await fetch(`models/${name}.json`)).json(), data = await (await fetch("data:application/octet-stream;base64," + glb)).arrayBuffer(), keep = self.createImageBitmap; // a .glb in base64: some hosts won't serve .glb
    self.createImageBitmap = undefined; // makes the loader use <img>, which strict page policies allow
    const parsing = new GLTFLoader().parseAsync(data, ""); self.createImageBitmap = keep;
    const g = await parsing; stale = 9;
    g.scene.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.material.metalness = 0; m.material.roughness = .85; if (m.material.transparent) { m.material.transparent = false; m.material.alphaTest = .4; } if (m.material.map) m.material.map.anisotropy = 16; });
    return g;
  })();
}
// stands a model on the ground at a given height, centred
function stand(obj, height) {
  const holder = new T.Group(); holder.add(obj); obj.updateMatrixWorld(true);
  const b = new T.Box3(), v = V(0, 0, 0); obj.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; m.skeleton?.update(); for (let i = 0; i < p.count; i += 7) { m.getVertexPosition(i, v); b.expandByPoint(v.applyMatrix4(m.matrixWorld)); } });
  const k = height / (b.max.y - b.min.y), c = b.getCenter(V(0, 0, 0)); obj.position.sub(V(c.x, b.min.y, c.z)); holder.scale.setScalar(k);
  const out = new T.Group(); out.add(holder); return out;
}
const actor = async (name, height, speed) => { const g = await model(name), o = clone(g.scene), mixer = new T.AnimationMixer(o), a = mixer.clipAction(g.animations[0]); a.play(); mixer.update(rnd(1)); const body = stand(o, height); 
  body.tick = dt => mixer.update(dt * speed);
  return body; };

// ---------- walking: a planted foot stays exactly where it landed, and every joint above it follows
// Lengths are parts of the animal's height. `at` is when each leg lands within one stride: an elephant sets down a hind foot,
// then the front one on that side; a camel swings both legs of a side almost together, which makes it roll.
const GAITS = {
  elephant: { stride: .56, duty: .7, lift: .035, land: .1, roll: .42, curl: .6, toe: .11, heel: -.06, at: { hl: 0, fl: .23, hr: .5, fr: .73 }, f: { bend: 1, girdle: .75, to: 0 }, h: { bend: 1, to: .01, low: .0075 }, sink: .013, bob: .005, sway: .013, tilt: .022, turn: .02 },
  camel: { stride: .6, duty: .63, lift: .06, land: .12, roll: .75, curl: .5, toe: .078, heel: -.027, at: { hl: 0, fl: .13, hr: .5, fr: .63 }, f: { bend: 1, girdle: .5, to: .012 }, h: { bend: -1, girdle: .5, to: .012, low: .006 }, sink: .009, bob: .012, sway: .016, tilt: .035, turn: .025 },
};
// returns walk(distance, seconds, ground): distance and ground(forward) are in the animal's own lengths
function walker(o, G, id = 0) {
  const J = {}, R = {}, X = V(1, 0, 0), Z = V(0, 0, 1), q = new T.Quaternion(), back = new T.Quaternion(), H = V(0, 0, 0), { hypot, atan2, acos } = Math;
  o.traverse(b => { if (b.isBone) { J[b.name] = b; R[b.name] = b.position.clone().add(R[b.parent.name] || V(0, 0, 0)); } });
  const legs = Object.keys(G.at).map(n => { const P = [..."abcd"].map(k => R[n + k]).filter(Boolean); return { n, P, at: G.at[n], ...G[n[0]], bones: P.map((_, i) => J[n + "abcd"[i]]), seg: P.slice(1).map((p, i) => ({ len: hypot(p.z - P[i].z, p.y - P[i].y), rest: atan2(p.z - P[i].z, P[i].y - p.y) })) }; });
  const A = G.stride * G.duty / 2, wave = (w, late) => cos(w - late * TAU);
  return (dist, t, ground = () => 0) => {
    const ph = dist / G.stride + id * .37, w = (ph % 1) * TAU, mood = id * 2.4, over = wave(w, .35), nod = wave(2 * w, .64), slope = Math.atan((ground(R.fla.z) - ground(R.hla.z)) / (R.fla.z - R.hla.z)), B = J.body;
    B.position.set(G.sway * over, R.body.y - G.sink + G.bob * nod + (ground(R.fla.z) + ground(R.hla.z)) / 2, R.body.z); B.rotation.set(-slope * .8 + G.tilt * .3 * wave(2 * w, .45), G.turn * wave(w, .1), -G.tilt * over); back.copy(B.quaternion).invert();
    for (const L of legs) {
      const u = ((ph - L.at) % 1 + 1) % 1, last = L.P.length - 1, foot = L.P[last]; let z, up = 0, pitch, pivot;
      if (u < G.duty) { const s = u / G.duty; z = A * (1 - 2 * s); pitch = s < .15 ? -G.land * (1 - s / .15) : s > .6 ? G.roll * ((s - .6) / .4) ** 2 : 0; pivot = s < .5 ? G.heel : G.toe; }
      else { const s = (u - G.duty) / (1 - G.duty), m = -G.stride * (1 - G.duty), a = s * s, b = a * s; z = A * (6 * a - 4 * b - 1) + m * (2 * b - 3 * a + s); up = G.lift * sin(PI * s) ** 1.3; pitch = mix(G.roll, -G.land, ease(s)) + G.curl * sin(PI * min(1, s * 1.35)); pivot = mix(G.toe, G.heel, ease(s)); }
      const F = foot.z + L.to + z, fz = F + pivot + foot.y * sin(pitch) - pivot * cos(pitch), fy = ground(F) + up - (L.low || 0) + foot.y * cos(pitch) + (pitch > 0 ? G.toe : G.heel) * sin(pitch); // the lowest edge of the sole decides the height
      H.copy(L.P[0]).sub(R.body).applyQuaternion(B.quaternion).add(B.position); const angle = atan2(foot.x - H.x, H.y - fy) - atan2(foot.x - L.P[0].x, L.P[0].y - foot.y), turns = []; let hz = H.z, hy = H.y, i = 0;
      if (last === 3) { const a = L.seg[0].rest + L.girdle * Math.atan((fz - foot.z) / (hy - fy)); turns.push(a - L.seg[0].rest); hz += L.seg[0].len * sin(a); hy -= L.seg[0].len * cos(a); i = 1; }
      const [p, r] = L.seg.slice(i), d = min(hypot(fz - hz, hy - fy), (p.len + r.len) * .9995), a = atan2(fz - hz, hy - fy) + L.bend * acos(clamp((p.len ** 2 + d * d - r.len ** 2) / (2 * p.len * d), -1, 1)), mz = hz + p.len * sin(a), my = hy - p.len * cos(a);
      turns.push(a - p.rest, atan2(fz - mz, my - fy) - r.rest, -pitch);
      L.bones.forEach((b, k) => { if (k) b.quaternion.setFromAxisAngle(X, turns[k - 1] - turns[k]); else b.quaternion.copy(back).multiply(q.setFromAxisAngle(Z, angle)).multiply(q.setFromAxisAngle(X, -turns[0])); });
    }
    const slow = sin(t * .31 + mood), tail = sin(t * 1.6 + mood) * .6 + sin(t * .7 + mood) * .4;
    if (J.t1) {
      J.neck.rotation.set(.02 * nod + .025 * slow, .04 * slow, 0); J.head.rotation.set(.03 * wave(2 * w, .3), .05 * sin(t * .23 + mood), .02 * wave(w, .5));
      for (let i = 1; i < 6; i++) J["t" + i].rotation.set(.045 * wave(2 * w, .3 + i * .07) - (i > 2 ? .13 * (slow + .6) : 0), 0, .05 * wave(w, .1 + i * .08));
      const flap = .1 + .13 * sin(t * 1.9 + mood) * (.6 + .4 * sin(t * .43 + mood)); J.el.rotation.y = -flap; J.er.rotation.y = flap * .9 + .02;
    } else {
      const a = .05 * wave(2 * w, .1), b = .035 * wave(2 * w, .22); J.n1.rotation.set(a, .04 * slow, 0); J.n2.rotation.set(b, .07 * slow, 0); J.head.rotation.set(-(a + b) * .85 + .02 * slow, .05 * slow, 0);
      J.rope.rotation.set(-(a + b) * .15 + .06 * wave(2 * w, .45), 0, .05 * wave(w, .3)); for (const [n, k] of [["wl", 1], ["wr", -1]]) J[n].rotation.set(.08 * wave(2 * w, .4), 0, .05 * k * max(0, k * over) + .02 * over);
    }
    J.q1.rotation.set(.05, 0, .12 * tail); J.q2.rotation.set(.04, 0, .16 * tail); if (J.q3) J.q3.rotation.z = .2 * tail;
  };
}

// an elephant's jhool: velvet with gold thread and a fringe
const jhools = {};
const jhool = color => jhools[color] ||= std({ side: T.DoubleSide, roughness: .75, alphaTest: .5, map: paint(512, 1024, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 26, w, h - 52); for (let i = 0; i < 26000; i++) { g.fillStyle = rnd() < .5 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.05)"; g.fillRect(rnd(w), 26 + rnd(h - 54), 1.5, 3); }
  const gold = ["#f3c75a", "#c98d22", "#ffe39a"], ring = (x, y, r, n, k) => { for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(i / n * TAU); g.fillStyle = gold[(i + k) % 3]; g.beginPath(); g.ellipse(0, -r, min(r * .16, 5.5), min(r * .34, 15), 0, 0, TAU); g.fill(); g.restore(); } };
  for (const [d, t] of [[34, 7], [84, 4], [94, 2]]) { g.strokeStyle = gold[0]; g.lineWidth = t; g.strokeRect(d - 22, d, w - 2 * d + 44, h - 2 * d); }
  for (let x = 60; x < w - 30; x += 49) for (const y of [59, h - 59]) { ring(x, y, 12, 8, 0); g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } for (let y = 108; y < h - 90; y += 49) for (const x of [37, w - 37]) { ring(x, y, 13, 8, 1); g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  for (const y of [h * .2, h * .5, h * .8]) for (const [r, n] of [[18, 10], [42, 18], [70, 28], [98, 38]]) ring(w / 2, y, r, n, n / 8); for (let y = 130; y < h - 110; y += 62) for (let x = 110 + (y / 62 % 2) * 31; x < w - 90; x += 62) if (min(...[.2, .5, .8].map(k => Math.hypot(x - w / 2, y - h * k))) > 150) ring(x, y, 9, 6, 2);
  for (let x = 3; x < w; x += 9) for (const y of [0, h - 28]) { g.fillStyle = gold[floor(rnd(3))]; g.fillRect(x, y, 6, 28); }
}) });

// ---------- the places
const PLACES = {
  taj() {
    const sun = V(-.62, .2, -.75), s = world({ top: "#4f78b4", mid: "#f0a98c", low: "#ffd7a3", sun, from: V(-.75, .5, .62), glow: "#ffb56b", light: "#ffd3a0", power: 4, ambient: .56, clouds: .75, haze: [140, 1000], reach: 105 });
    const vein = grain("#fbf3ea", .045, 1, 1, (g, w, h) => { for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(140,118,108,${rnd(.05, .2)})`; g.lineWidth = rnd(.4, 1.4); g.beginPath(); let x = rnd(w), y = 0; g.moveTo(x, y); while (y < h) g.lineTo(x += rnd(-9, 9), y += 11); g.stroke(); } for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * 32 - 64; x < w; x += 64) { const k = hash(x + 70, y); g.fillStyle = `rgba(120,90,70,${k * .055})`; g.fillRect(x, y, 64, 64); g.fillStyle = "rgba(110,88,78,.3)"; g.fillRect(x, y, 64, .9); g.fillRect(x, y, .9, 64); } });
    const marble = rock(vein, 8, { roughness: .4, bumpScale: .7 }), shade = rock(vein, 8, { color: "#d3c5bb", roughness: .6 }), gold = std({ color: "#ffcf6b", metalness: 1, roughness: .28 }), red = rock(grain("#a5502f", .16, 1, 1, blocks), 9);
    const inlay = rock(paint(512, 512, (g, w, h) => { g.scale(2, 2); g.fillStyle = "#f3e6d8"; g.fillRect(0, 0, 256, 256); creeper(g, 256, 256, "#5d6b3d", "#7f8f4c", "#b5482f", 3); }), 3.4, { roughness: .4, bumpScale: 0 }), dark = rock(jali("#d9c9ba", "#33262a"), 1.5, { bumpScale: 3 });
    const ink = rock(paint(512, 512, (g, w, h) => { g.fillStyle = "#f1e4d6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2c2226"; g.lineCap = "round"; for (let c = 0; c < 4; c++) for (let y = 0; y < h; y += 26) { const x = c * 128 + 64; g.lineWidth = rnd(5, 9); g.beginPath(); g.moveTo(x - rnd(18, 40), y + rnd(20)); g.bezierCurveTo(x - 10, y + rnd(-18, 26), x + 12, y + rnd(-14, 34), x + rnd(20, 42), y + rnd(22)); g.stroke(); g.fillStyle = "#2c2226"; g.beginPath(); g.arc(x + rnd(-34, 34), y + rnd(24), rnd(2, 4.5), 0, TAU); g.fill(); } }), 5, { roughness: .45, bumpScale: 0 }); // a band that reads as the Taj's writing from here; it spells nothing
    const g = new T.Group(), octa = (h, c, y) => slab(new T.Shape([[-h, -h + c], [-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c]].map(p => new T.Vector2(...p))), y).rotateX(-PI / 2);
    add(g, box(96, 6, 96), marble); add(g, box(98, .7, 98), marble, 0, 5.6); add(g, box(330, 1.2, 130), red, 0, -1.2);
    for (let q = 0; q < 4; q++) for (let i = -7; i <= 7; i++) if (abs(i) > 0) { const f = new T.Group(); f.rotation.y = q * PI / 2; g.add(f); add(f, frame(5.4, 5, 3.6, 4, .4), marble, i * 6.1, .3, 48); add(f, arch(3.6, 4), shade, i * 6.1, .3, 48.06); }
    const b = new T.Group(); b.position.y = 6; g.add(b);
    add(b, octa(28.5, 9, 24), marble); add(b, octa(29.2, 9.2, .9), marble, 0, 23.4); add(b, octa(28.9, 9.1, 1.4), marble);
    const merlon = slab(ARCH(new T.Shape(), .95, 1.3), .25, 4), bay = (f, x, y, z, w) => { add(f, frame(w, 11.2, w * .66, 8.6, 1.5, .8), marble, x, y, z - .1); add(f, arch(w * .66, 8.6), shade, x, y + .8, z + .04); add(f, arch(w * .3, 4.6), dark, x, y + .8, z + .09); add(f, frame(w * .9, 10.3, w * .84, 9.9, .1, .2), inlay, x, y + .4, z + 1.36); };
    for (let q = 0; q < 4; q++) {
      const f = new T.Group(); f.rotation.y = q * PI / 2; b.add(f);
      add(f, box(21.4, 32, 1.4), marble, 0, 0, 28); add(f, frame(21.4, 32, 13.4, 25, 4.4), marble, 0, 0, 28.5); add(f, arch(13.4, 25), shade, 0, 0, 28.74);
      add(f, frame(19, 30.4, 14.6, 26, .16), ink, 0, 0, 32.84); add(f, frame(16.4, 28.6, 15, 26.3, .22), inlay, 0, 0, 32.86); for (let i = -9; i <= 9; i++) add(f, merlon, marble, i * 1.13, 32.4, 32.6); add(f, box(21.9, .9, 5.4), marble, 0, 31.6, 30.6);
      add(f, frame(8, 14, 4.8, 9.6, .5), marble, 0, 0, 28.75); add(f, arch(4.8, 9.6), dark, 0, 0, 28.84); add(f, arch(5, 5.4), dark, 0, 14.6, 28.8);
      for (const x of [-10.7, 10.7]) { add(f, new T.CylinderGeometry(.55, .6, 36, 10).translate(0, 18, 0), marble, x, 0, 32.4); add(f, spire(.7), gold, x, 36, 32.4); }
      for (const x of [-15.2, 15.2]) for (const y of [.6, 12]) bay(f, x, y, 28.5, 8.2); for (let i = 0; i < 8; i++) for (const q of [-1, 1]) add(f, merlon, marble, q * (11.6 + i * 1.1), 24.3, 28.8);
      const e = new T.Group(); e.rotation.y = q * PI / 2 + PI / 4; b.add(e); for (const y of [.6, 12]) bay(e, 0, y, 33.95, 9.4); for (let i = -5; i <= 5; i++) add(e, merlon, marble, i * 1.1, 24.3, 34.2);
      chhatri(b, 4.3, 5.4, marble, marble, gold, 17 * (q % 2 ? 1 : -1), 24.2, 17 * (q > 1 ? 1 : -1));
      const m = new T.Group(); m.position.set(43 * (q % 2 ? 1 : -1), 0, 43 * (q > 1 ? 1 : -1)); b.add(m);
      add(m, new T.CylinderGeometry(4, 4.3, 2, 8).translate(0, 1, 0), marble); add(m, new T.CylinderGeometry(2, 3, 38, 32).translate(0, 20, 0), marble);
      for (const [y, r] of [[13, 3.9], [25.5, 3.6], [38, 3.3]]) { add(m, new T.CylinderGeometry(r, r - 1.1, 1.3, 24).translate(0, y, 0), marble); add(m, new T.CylinderGeometry(r, r, .16, 32).translate(0, y + 1.45, 0), marble); add(m, new T.CylinderGeometry(r * .97, r * .97, .8, 32, 1, true).translate(0, y + 1, 0), dark); for (let i = 0; i < 16; i++) add(m, box(.3, 1.3, .7), marble, cos(i / 16 * TAU) * (r - .55), y - 1.7, sin(i / 16 * TAU) * (r - .55), -i / 16 * TAU); }
      chhatri(m, 2.1, 3.6, marble, marble, gold, 0, 39, 0);
    }
    add(b, new T.CylinderGeometry(11, 11.4, 8.4, 48).translate(0, 4.2, 0), marble, 0, 24); add(b, new T.TorusGeometry(11.1, .45, 8, 60).rotateX(PI / 2), marble, 0, 32); add(b, new T.CylinderGeometry(11.35, 11.45, 1.5, 64, 1, true), inlay, 0, 30.3); for (let i = 0; i < 44; i++) { const q = new T.Group(); q.rotation.y = i / 44 * TAU; b.add(q); add(q, slab(ARCH(new T.Shape(), 1.45, 2.1), .3), marble, 0, 32.3, 11.15); } for (let i = 0; i < 16; i++) { const q = new T.Group(); q.rotation.y = i / 16 * TAU; b.add(q); add(q, frame(3.2, 4.6, 2.1, 3.6, .3), marble, 0, 24.9, 11); add(q, arch(2.1, 3.6), shade, 0, 24.9, 11.32); }
    add(b, lathe([[10.8, 0], [11.9, 3], [12.5, 7], [12.2, 11], [10.6, 15.4], [7.8, 19.4], [4.4, 22.8], [1.7, 25.2], [.3, 26.6]], 80), marble, 0, 32.2); add(b, lathe([[4.4, 0], [3, 1.4], [1, 2.6], [0, 3.4]], 24), shade, 0, 55); add(b, spire(1.8), gold, 0, 58);
    for (const x of [-128, 128]) { const m = new T.Group(); m.position.set(x, 0, 0); m.rotation.y = x > 0 ? -PI / 2 : PI / 2; g.add(m); add(m, box(58, 17, 24), red); add(m, frame(17, 23, 11, 17, 3), red, 0, 0, 12); add(m, arch(11, 17), dark, 0, 0, 12.1); for (const k of [-19, 19]) { add(m, frame(12, 15, 8, 11, 1.4), red, k, 0, 12); add(m, arch(8, 11), dark, k, 0, 12.1); add(m, dome(6), marble, k, 18); add(m, spire(.9), gold, k, 31); } add(m, dome(8), marble, 0, 19); add(m, spire(1.2), gold, 0, 36); }
    s.add(bake(g));
    // garden, pool and cypress
    const lawn = std({ roughness: 1, map: grain("#4d6a2a", .2, 130, 130, (g, w, h) => { g.lineWidth = .9; for (let i = 0; i < 3000; i++) { const x = rnd(w), y = rnd(h), k = rnd(1); g.strokeStyle = `rgba(${floor(60 + k * 80)},${floor(95 + k * 75)},${floor(30 + k * 25)},.75)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-3, 3), y - rnd(3, 8)); g.stroke(); } }) }), tiles = grain("#c08560", .14, 2, 38, blocks), path = std({ map: tiles, bumpMap: tiles, bumpScale: 2 });
    add(s, new T.PlaneGeometry(900, 900).rotateX(-PI / 2), lawn, 0, -1.5, 0).castShadow = false;
    for (const x of [-15.5, 15.5]) add(s, box(11, .5, 210), path, x, -1.4, 160); for (const x of [-9.2, 9.2]) add(s, box(1.6, .9, 210), marble, x, -1.4, 160);
    const pool = lake(17, 210, V(-.6, .3, -.7), { rough: .35, size: 9, color: 0x24434a, speed: .22 }); pool.position.set(0, -.9, 160); s.add(pool);
    const rows = []; for (let i = 0; i < 40; i++) { const x = (i % 2 ? 1 : -1) * 25, z = 66 + floor(i / 2) * 9.6, k = rnd(.85, 1.1); for (const [y, r, n] of [[.6, 1.25, 60], [2, 1.45, 72], [3.5, 1.3, 60], [5, 1.02, 48], [6.3, .7, 34], [7.4, .36, 18]]) rows.push([x, y * k - .6, z, r, n]); }
    s.add(leaves(rows, .5, ["#4a7a3a", "#5d8f45", "#3d6a33", "#74a04c"], { narrow: true, heart: "#22391a", flat: 1.15 }));
    s.add(leaves([...Array(46)].map((_, i) => [(i % 2 ? 1 : -1) * rnd(48, 170), rnd(3, 7), rnd(-90, 170), rnd(6, 10), 480]), 1.35, ["#567d36", "#6f9340", "#446a32", "#8aa14b"]));
    const fog = mist(s, 16, () => V(rnd(-170, 170), rnd(0, 8), rnd(40, 130)), 34, "#ffe3c4", .3), flock = birds(s, 26, V(20, 62, 20), 60, 1.1, "#4a3540");
    return { s, near: 2, cam: p => [V(mix(0, 5, p), mix(4.2, 15, p), mix(232, 128, ease(p))), V(0, mix(27, 30, p), 0)], fov: 32, tick(t) { pool.onTick(t); fog(t); flock(t); } };
  },

  peacock() {
    const sun = V(.5, .5, .4), s = world({ top: "#5d7a86", mid: "#9db8b4", low: "#cfe0cf", sun, glow: "#fff0c8", light: "#fff1cf", power: 2.6, ambient: .8, clouds: 1, disc: 0, haze: [9, 46], reach: 7 });
    const stone = rock(grain("#c4754f", .15, 1, 1, blocks), 2.6, { roughness: .9 }), cream = rock(paint(768, 768, (g, w, h) => { g.scale(3, 3); g.fillStyle = "#efdcc0"; g.fillRect(0, 0, 256, 256); creeper(g, 256, 256, "#8a5a2c", "#4f7a45", "#b83a2a", 4); }), 1.5, { bumpScale: .5 }), column = lathe([[.3, 0], [.3, .16], [.22, .24], [.27, .34], [.19, .46], [.17, 1.6], [.155, 3.2], [.2, 3.3], [.16, 3.42], [.27, 3.72], [.3, 3.8]], 24), floorT = grain("#d9c7ae", .08, 46, 46, (g, w, h) => { g.fillStyle = "rgba(120,60,40,.5)"; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.lineTo(0, h / 2); g.fill(); g.strokeStyle = "#f4e8d5"; g.lineWidth = 7; g.stroke(); });
    add(s, new T.CircleGeometry(40, 48).rotateX(-PI / 2), std({ map: floorT, roughness: .22 }));
    const g = new T.Group(); for (const x of [-4.6, 0, 4.6]) { add(g, frame(4.6, 5.4, 3.1, 4.3, .6), stone, x, 0, -4.4); add(g, frame(3.9, 4.9, 3.3, 4.5, .1), cream, x, 0, -3.85); for (const q of [-2.3, 2.3]) { add(g, column, stone, x + q, 0, -3.55); add(g, box(.62, .22, .5), stone, x + q, 3.8, -3.6); add(g, box(.5, 1.3, .3), stone, x + q, 4, -3.65); } }
    add(g, box(14.4, .35, 1.4), stone, 0, 5.3, -4); for (let i = 0; i < 46; i++) add(g, box(.1, .2, .42), stone, -6.9 + i * .307, 5.12, -3.42); for (const x of [-4.6, 0, 4.6]) chhatri(g, .95, 1.1, stone, stone, std({ color: "#ffcf6b", metalness: 1, roughness: .3 }), x, 5.6, -4.1); s.add(bake(g));
    s.add(leaves([...Array(26)].map(() => [rnd(-10, 10), rnd(.5, 4.5), rnd(-11, -7), rnd(1.3, 2.4), 420]).concat([[-5.4, .5, -1.6, .8, 260], [5.6, .5, -1.8, .9, 260], [-4.2, .3, -2.7, .6, 200]]), .36, ["#2d6b34", "#3f8a3c", "#1f5230", "#6fa04a"]));
    // the bird, built from scratch
    const bird = new T.Group(); s.add(bird);
    const plume = paint(256, 256, (g, w, h) => { g.fillStyle = "#0b3fae"; g.fillRect(0, 0, w, h); for (let y = 0; y < 17; y++) for (let x = 0; x < 16; x++) { const X = x * 16 + (y % 2) * 8, Y = y * 16, q = g.createRadialGradient(X, Y - 5, 1, X, Y, 11); q.addColorStop(0, "#0a2f8c"); q.addColorStop(.7, "#1466dd"); q.addColorStop(.92, "#1fd0c8"); q.addColorStop(1, "rgba(8,30,90,.9)"); g.fillStyle = q; g.beginPath(); g.arc(X, Y, 11, 0, TAU); g.fill(); } }, 4, 8);
    const blue = new T.MeshPhysicalMaterial({ map: plume, roughness: .32, metalness: .55, iridescence: 1, iridescenceIOR: 1.7, sheen: 1, sheenColor: new T.Color("#17c8c0") });
    add(bird, loft([[0, .56, -.42, .1], [0, .58, -.2, .23], [0, .62, .06, .27], [0, .74, .27, .21], [0, .98, .37, .115], [0, 1.22, .35, .078], [0, 1.4, .36, .078], [0, 1.45, .43, .07], [0, 1.44, .5, .03]], 90, 28), blue);
    add(bird, new T.ConeGeometry(.028, .13, 10).rotateX(PI / 2 + .25), std({ color: "#c9bda4" }), 0, 1.42, .55);
    for (const q of [-1, 1]) {
      add(bird, new T.SphereGeometry(.017, 12, 10), std({ color: "#120a08", roughness: .1 }), q * .06, 1.455, .45);
      for (const y of [.03, -.032]) { const w = add(bird, new T.SphereGeometry(.03, 10, 8), std({ color: "#fff" }), q * .056, 1.452 + y, .435); w.scale.set(.35, .3, 1.1); }
      const wing = add(bird, new T.SphereGeometry(.3, 24, 16), std({ map: paint(128, 128, (g, w, h) => { g.fillStyle = "#b98a55"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a2415"; for (let i = 0; i < 260; i++) g.fillRect(rnd(w), rnd(h), rnd(6, 18), 2); }) }), q * .2, .6, -.1); wing.scale.set(.28, .55, 1.15); wing.rotation.x = -.12;
      add(bird, new T.CylinderGeometry(.018, .016, .36, 8).translate(0, .18, 0), std({ color: "#7d6d5c" }), q * .1, .02, .05); add(bird, new T.SphereGeometry(.085, 14, 10), std({ color: "#5b4a3a" }), q * .1, .4, .04);
      for (const a of [-.5, 0, .5, PI]) add(bird, new T.CapsuleGeometry(.011, .11, 3, 6).rotateX(PI / 2).translate(0, 0, .06), std({ color: "#7d6d5c" }), q * .1, .02, .05, a);
    }
    for (let i = 0; i < 13; i++) { const a = (i - 6) / 6 * .62, c = new T.Group(); c.position.set(0, 1.47, .36); c.rotation.set(-.15, 0, a); bird.add(c); add(c, new T.CylinderGeometry(.003, .003, .2, 5).translate(0, .1, 0), blue); add(c, new T.SphereGeometry(.018, 8, 8), blue, 0, .2, 0).scale.set(1, 1.4, .3); }
    const feather = eye => paint(320, 1280, g => {
      const w = 160, h = 640; g.scale(2, 2); const c = w / 2; g.lineCap = "round";
      for (let i = 0; i < 300; i++) { const y = h - 6 - i / 300 * (h - 70), len = mix(20, 74, (i / 300) ** .7) * rnd(.75, 1.05); for (const q of [-1, 1]) { g.strokeStyle = ["#1d7a45", "#2ba05c", "#8a7a24", "#13603f", "#b99b34"][floor(rnd(5))]; g.lineWidth = rnd(1.4, 3); g.beginPath(); g.moveTo(c, y); g.quadraticCurveTo(c + q * len * .5, y - 12, c + q * len, y - 40 * rnd(.7, 1.2)); g.stroke(); } }
      g.strokeStyle = "#e6d9b0"; g.lineWidth = 3; g.beginPath(); g.moveTo(c, h); g.lineTo(c, 90); g.stroke();
      if (eye) for (const [rx, ry, col, dy] of [[66, 78, "#6f9a34", 0], [58, 69, "#c98a2c", 2], [50, 60, "#7a3d18", 4], [40, 49, "#12a9b8", 8], [25, 31, "#0d1a6e", 13]]) { g.fillStyle = col; g.beginPath(); g.ellipse(c, 88 + dy, rx, ry, 0, 0, TAU); g.fill(); }
    });
    const looks = [feather(0), feather(1)], layers = [[34, 2.1, .25, 1, 0], [33, 1.78, .24, 1, .03], [30, 1.46, .22, 1, .06], [27, 1.15, .2, 1, .09], [25, .86, .18, 1, .12], [40, .62, .2, 0, .15]].map(([n, len, w, eye, z], k) => {
      const map = looks[eye], g = new T.PlaneGeometry(w, len, 2, 10).translate(0, len / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -((p.getY(i) / len) ** 2) * .1 * len + abs(p.getX(i)) * .25); g.computeVertexNormals();
      const m = new T.InstancedMesh(g, new T.MeshPhysicalMaterial({ map, alphaTest: .35, side: T.DoubleSide, roughness: .4, metalness: .35, iridescence: .7, emissive: "#fff", emissiveMap: map, emissiveIntensity: .1 }), n); m.position.set(0, .56, -.36 + z); m.rotation.x = -.16; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; bird.add(m); return { m, n, k };
    });
    const o = new T.Object3D(); let open = .75;
    const rain = (() => { const n = 420, p = new Float32Array(n * 6), g = new T.BufferGeometry(), a = [...Array(n)].map(() => [rnd(-9, 9), rnd(8), rnd(-6, 4), rnd(.8, 1.3)]); g.setAttribute("position", new T.BufferAttribute(p, 3)); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: "#eefaff", transparent: true, opacity: .34 })); l.frustumCulled = false; s.add(l); return t => { a.forEach(([x, y, z, k], i) => { const h = ((y - t * 8 * k) % 8 + 8) % 8; p.set([x, h, z, x + .02, h + .24, z], i * 6); }); g.attributes.position.needsUpdate = true; }; })();
    return { s, fov: 30, cam: p => [V(mix(-1.5, 1.6, p), mix(1.15, 1.7, p), mix(7.6, 6.6, p)), V(0, 1.22, -.2)], tick(t, dt, p, loud) {
      open += (mix(.78, 1, loud * 1.6 > 1 ? 1 : loud * 1.6) - open) * min(1, dt * 5); rain(t); bird.rotation.y = sin(t * .35) * .2; bird.position.y = abs(sin(t * 1.4)) * .012;
      for (const { m, n, k } of layers) { for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 2; o.rotation.set(sin(t * 1.3 + i * .4) * .025, u * .32, -u * open * (1.95 - k * .05) + sin(t * (22 + loud * 14) + i * 1.9) * (.004 + loud * .022)); o.position.set(0, 0, abs(u) * -.03 + (i % 2) * .008); o.scale.setScalar(1 - abs(u) ** 3 * .12 + (i % 2) * .03); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }
    } };
  },

  tiger() {
    const sun = V(-.75, .2, -.5), s = world({ top: "#6b5a4a", mid: "#e08a3c", low: "#ffc772", sun, from: V(-.55, .5, .65), glow: "#ffb040", light: "#ffc987", power: 3.6, ambient: .7, clouds: .4, haze: [10, 62], reach: 9 });
    const run = { value: 0 }, soil = grain("#a07a3c", .2, 40, 40); add(s, new T.PlaneGeometry(160, 160).rotateX(-PI / 2), std({ map: soil }));
    const straw = ["#d9a441", "#c98f34", "#b0822c", "#e7bd63", "#9c8834"], far = grass(26000, 50, 15, .6, straw, run), near = grass(15000, 50, 7, .2, straw, run); far.position.z = -8.1; near.position.z = 2.6; s.add(far, near);
    const strip = () => {
      const g = new T.Group(), bark = grain("#6a4c34", .3, 2, 5, (g, w, h) => { for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(25,12,5,${rnd(.1, .4)})`; g.fillRect(rnd(w), rnd(h), rnd(1, 3), rnd(14, 60)); } }), wood = std({ map: bark, bumpMap: bark, bumpScale: 3, roughness: 1 }), red = rock(grain("#a5583a", .16, 1, 1, blocks), 2.4), spots = [], parts = new T.Group();
      for (let i = 0; i < 15; i++) { const x = rnd(-30, 30), z = rnd(-24, -7), h = rnd(5, 9); const tips = []; for (let k = 0; k < 5; k++) { const c = [x + rnd(-1.9, 1.9), h + rnd(-1.8, .9), z + rnd(-1.5, 1.5), rnd(.8, 1.5), 95]; spots.push(c); tips.push(c); } trunk(parts, wood, x, z, h, .2, tips); }
      const ruin = new T.Group(); ruin.position.set(8, 0, -13); parts.add(ruin); add(ruin, box(5, .7, 5), red); chhatri(ruin, 1.9, 3, red, red, red, 0, .7, 0);
      g.add(bake(parts), leaves(spots, .5, ["#8d8a34", "#b39437", "#6f7d33", "#c98a34"], { heart: "#3a3315" })); return g;
    }, strips = [strip()]; strips.push(strips[0].clone(), strips[0].clone()); s.add(...strips);
    s.userData.sun.shadow.normalBias = .06; let cat; actor("tiger", 1.05, .62).then(a => { cat = a; a.traverse(m => { if (m.isMesh) { m.material.side = T.FrontSide; m.receiveShadow = false; m.material.color.setScalar(1.2); /* its file has inner surfaces that would show through the legs */ m.material.bumpMap = m.material.map; m.material.bumpScale = 1.2; } }); a.rotation.y = PI / 2; s.add(a); });
    const dust = mist(s, 9, () => V(rnd(-14, 14), rnd(.2, 1), rnd(-6, -1)), 3.4, "#ffd58a", .22), flock = birds(s, 9, V(0, 10, -26), 16, .3, "#3a2a1c");
    return { s, fov: 28, cam: p => { const a = mix(.42, -.5, ease(p)), r = mix(6.6, 5.6, p); return [V(sin(a) * r, mix(.75, 1.15, p), cos(a) * r), V(.05, .6, 0)]; }, tick(t, dt) { run.value += dt * 4.4; soil.offset.x = run.value / 160 * 40; strips.forEach((g, i) => { g.position.x = (((i * 60 - run.value) % 180) + 270) % 180 - 90; }); cat?.tick(dt); dust(t); flock(t); } };
  },

  elephant() {
    const sun = V(.8, .24, -.55), s = world({ top: "#3d4a86", mid: "#e8795a", low: "#ffc08a", sun, from: V(.7, .55, .6), glow: "#ff9a55", light: "#ffcf9c", power: 3.3, ambient: .85, clouds: .8, haze: [30, 190], reach: 26 });
    add(s, new T.PlaneGeometry(400, 400).rotateX(-PI / 2), std({ map: grain("#c08a58", .2, 110, 110, (g, w, h) => { for (let i = 0; i < 260; i++) { const x = rnd(w), y = rnd(h), r = rnd(.6, 2.4); g.fillStyle = "rgba(60,25,10,.4)"; g.beginPath(); g.ellipse(x + .6, y + .7, r * 1.2, r, 0, 0, TAU); g.fill(); g.fillStyle = `rgba(${floor(rnd(170, 225))},${floor(rnd(125, 165))},${floor(rnd(85, 120))},1)`; g.beginPath(); g.ellipse(x, y, r * 1.1, r * .8, rnd(3), 0, TAU); g.fill(); } }) }));
    model("temple").then(g => { const t = g.scene.clone(true); t.traverse(m => { if (/idol/i.test(m.name) || /idol/i.test(m.material?.name || "")) m.visible = false; }); const b = stand(t, 21); b.position.set(-3, 0, -46); b.rotation.y = .5; s.add(b); });
    const spots = [], parts = new T.Group(), wood = std({ color: "#5a4330" }); for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * rnd(24, 62), z = rnd(-46, -8), h = rnd(4, 7); const tips = []; for (let k = 0; k < 5; k++) { const c = [x + rnd(-2.8, 2.8), h + rnd(-.4, 2.2), z + rnd(-2.2, 2.2), rnd(1.6, 2.6), 150]; spots.push(c); tips.push(c); } trunk(parts, wood, x, z, h, .36, tips); } s.add(bake(parts), leaves(spots, .8, ["#4a7a36", "#668d3b", "#365f2e", "#869644"]));
    // a herd on its way past: everyone walks at the same speed, so the calf has to take quicker steps
    const herd = [], pace = .95, loop = 46;
    model("elephant").then(g => [[0, 3.1, 0], [-9.5, 2.75, -2.2], [-12.2, 1.6, .9], [-21.5, 3, -.6], [-31, 2.65, -2]].forEach(([x, h, z], i) => {
      const o = clone(g.scene), a = new T.Group(); a.add(o); a.scale.setScalar(h); a.position.z = z; a.rotation.y = PI / 2; s.add(a);
      o.traverse(m => { if (!m.isMesh) return; const n = m.material.name; if (n === "tusk") m.visible = h > 2; else if (n === "cloth") { const c = ["#a3122b", 0, 0, "#12557a", "#7a1f6a"][i]; m.visible = !!c; if (c) m.material = jhool(c); } else if (n === "skin") { m.material.color.set("#cfc8cc"); m.material.bumpMap = m.material.map; m.material.bumpScale = 1.6; } });
      herd.push([a, x, h, walker(o, GAITS.elephant, i)]);
    }));
    const petals = falling(s, 170, V(15, 9, 9), ["#ff9a1f", "#ffb81c", "#e8541a", "#c4125b"], .13, .7), flock = birds(s, 18, V(0, 24, -40), 34, .7, "#3a2436"), dust = mist(s, 9, () => V(rnd(-22, 22), .7, rnd(-7, 4)), 5, "#ffcf9c", .25);
    return { s, fov: 30, cam: p => { const a = mix(.5, -.42, ease(p)); return [V(sin(a) * 18, mix(1.7, 3.6, p), cos(a) * 18), V(0, 2.4, -1)]; }, tick(t, dt) { herd.forEach(([a, x, h, walk]) => { const d = t * pace + x; a.position.x = ((d % loop) + loop) % loop - loop / 2; walk(d / h, t); }); petals(t); flock(t); dust(t); } };
  },

  kerala() {
    const sun = V(-.35, .2, -.9), s = world({ top: "#4d8a9c", mid: "#f3d08a", low: "#fff0bd", sun, from: V(-.6, .7, .5), glow: "#ffe08a", light: "#fff0c4", power: 3, ambient: .9, clouds: .6, haze: [34, 210], reach: 30 });
    const water = lake(600, 600, sun, { rough: 1.1, size: 3.4, color: 0x1d4a3c, shine: 0xffe9a8, speed: .3 }); s.add(water);
    const bark = std({ map: grain("#8a7258", .2, 1, 9, (g, w, h) => { g.fillStyle = "rgba(40,24,10,.4)"; for (let y = 0; y < h; y += 26) g.fillRect(0, y, w, 6); }) }), frond = (() => {
      const pos = [], n = 40; for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const u = i / n, x = u * 4.2, y = .9 * sin(u * 2.1) - u * u * 1.9, len = 1.15 * sin(min(1, u * 1.15 + .12) * PI) + .2, a = [x, y, 0], b = [x + .1, y - .02, 0], c = [x + len * .62, y - len * .55, q * len * .8]; pos.push(...a, ...b, ...c); if (q > 0) { const v = (i + 1) / n, d = [v * 4.2, .9 * sin(v * 2.1) - v * v * 1.9], k = .045 * (1 - u) + .012; pos.push(x, y + .015, -k, x, y + .015, k, d[0], d[1] + .015, k, x, y + .015, -k, d[0], d[1] + .015, k, d[0], d[1] + .015, -k); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
    const crown = new T.Object3D(), palms = [], trunks = new T.Group(), nuts = std({ color: "#8a8a2a" });
    for (let i = 0; i < 46; i++) { const q = i % 2 ? 1 : -1, x = q * rnd(17, 44), z = rnd(-85, 12), h = rnd(8, 13), lean = -q * rnd(.6, 3.6); add(trunks, loft([[0, -.5, 0, .3], [lean * .15, h * .35, 0, .2], [lean * .5, h * .7, .1, .17], [lean, h, .2, .13]], 14, 8), bark, x, .6, z); for (let k = 0; k < 4; k++) add(trunks, new T.SphereGeometry(.2, 8, 6), nuts, x + lean + rnd(-.3, .3), h + .35, z + .2 + rnd(-.3, .3)); palms.push([x + lean, h + .6, z + .2]); }
    s.add(bake(trunks)); const heads = new T.InstancedMesh(frond, std({ side: T.DoubleSide, roughness: .55 }), palms.length * 17), col = new T.Color(); heads.castShadow = true; heads.frustumCulled = false; palms.forEach((_, i) => { for (let k = 0; k < 17; k++) heads.setColorAt(i * 17 + k, col.set(["#3f7a2c", "#558f34", "#2f6428", "#86a040"][(k + i) % 4])); }); s.add(heads);
    const bank = std({ map: grain("#4f6b2a", .2, 30, 12) }); for (const q of [-1, 1]) { const g = new T.PlaneGeometry(60, 190, 24, 70).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const e = q * p.getX(i) + 30; p.setY(i, clamp((e - 2 - fbm(p.getZ(i) * .12, q * 7, 3) * 9) * .3, -1, 1.1) + fbm(p.getX(i) * .3, p.getZ(i) * .3, 3) * .5); } g.computeVertexNormals(); add(s, g, bank, q * 42, 0, -45); }
    s.add(leaves([...Array(34)].map((_, i) => [(i % 2 ? 1 : -1) * rnd(18, 34), rnd(.8, 1.8), rnd(-80, 8), rnd(1.4, 2.6), 120]), .95, ["#2f6a2c", "#4a8a35", "#1f5228", "#7da33f"]));
    // the houseboat
    const boat = new T.Group(), wood = std({ map: grain("#4a2c1a", .16, 3, 1, (g, w, h) => { g.fillStyle = "rgba(0,0,0,.4)"; for (let y = 0; y < h; y += 40) g.fillRect(0, y, w, 3); }), roughness: .45 }), cane = std({ map: grain("#c79a55", .16, 5, 3, (g, w, h) => { g.strokeStyle = "rgba(70,40,10,.4)"; g.lineWidth = 3; for (let i = -h; i < w; i += 18) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }), side: T.DoubleSide });
    const hull = new T.CylinderGeometry(1, 1, 1, 40, 24, true, PI / 2, PI).rotateZ(PI / 2), hp = hull.attributes.position; for (let i = 0; i < hp.count; i++) { const u = hp.getX(i) * 2, k = (1 - abs(u) ** 2.6) ** .6 + .02; hp.setXYZ(i, u * 9.6, min(0, hp.getY(i)) * 1.25 * (k * .7 + .3) + abs(u) ** 4 * 2.6, hp.getZ(i) * 1.9 * k); } hull.computeVertexNormals(); wood.side = T.DoubleSide; add(boat, hull, wood, 0, 1); add(boat, box(13, .1, 3.2), wood, 0, 1);
    const thatch = std({ map: cane.map, bumpMap: cane.map, bumpScale: 4, side: T.DoubleSide }), rope = std({ color: "#5b3a1e" }), inside = std({ color: "#2a160c" }), lamp = new T.MeshBasicMaterial({ color: "#ffcf80" }), curtain = std({ color: "#f3e3c3", roughness: 1 }), brass = std({ color: "#d9a441", metalness: .9, roughness: .3 });
    for (const [x, w, h] of [[-.8, 7.6, 1.15], [4.4, 2.8, .85], [-5.5, 2, .8]]) {
      add(boat, new T.CylinderGeometry(1, 1, w, 40, 1, true, -PI / 2, PI).rotateZ(PI / 2), thatch, x, 2.5, 0).scale.set(1, h, 1.75);
      for (let k = 0; k <= w / .62; k++) { const q = add(boat, new T.TorusGeometry(1, .02, 5, 26, PI).rotateY(PI / 2), rope, x - w / 2 + .03 + k * (w - .06) / floor(w / .62), 2.5, 0); q.scale.set(1.6, h * 1.012, 1.768); } // the ropes that tie the thatch down
      for (const q of [-1, 1]) { add(boat, new T.CylinderGeometry(.05, .05, w + .1, 8).rotateZ(PI / 2), rope, x, 2.52, q * 1.77); add(boat, new T.CylinderGeometry(.045, .045, w, 8).rotateZ(PI / 2), wood, x, 1.42, q * 1.74); add(boat, box(w - .3, .42, .06), thatch, x, 1, q * 1.68); add(boat, box(w - .3, 1.45, .05), inside, x, 1.02, q * 1.52);
        const n = w > 5 ? 6 : 2, bay = (w - .3) / n; for (let k = 0; k <= n; k++) add(boat, new T.CylinderGeometry(.05, .06, 1.6, 8).translate(0, .8, 0), wood, x - (w - .3) / 2 + k * bay, .95, q * 1.7); for (let k = 0; k < n; k++) { const m = x - (w - .3) / 2 + (k + .5) * bay; add(boat, box(bay, .16, .08), wood, m, 2.34, q * 1.7); for (const e of [-1, 1]) add(boat, new T.CylinderGeometry(.05, .15, .85, 7, 1).translate(0, .42, 0).scale(1, 1, .4), curtain, m + e * (bay / 2 - .16), 1.48, q * 1.62); if (k % 2 === 0) add(boat, new T.SphereGeometry(.07, 10, 8), lamp, m, 2.1, q * 1.58); } }
    }
    for (const x of [-7.3, 6.9]) for (const q of [-1, 1]) { for (let k = 0; k < 5; k++) add(boat, new T.CylinderGeometry(.03, .03, .6, 6).translate(0, .3, 0), wood, x - .8 + k * .4, 1.1 + abs(x) * .012, q * (1.2 - abs(k - 2) * .05)); add(boat, new T.CylinderGeometry(.035, .035, 1.8, 6).rotateZ(PI / 2), wood, x, 1.72, q * 1.16); }
    for (const q of [-1, 1]) { add(boat, new T.SphereGeometry(.16, 14, 10), brass, q * 9.45, 3.5); }
    const ship = new T.Group(); ship.add(bake(boat)); s.add(ship);
    // lotus pond in front
    const pad = new T.CircleGeometry(1, 28, .22, TAU - .44).rotateX(-PI / 2), pads = new T.InstancedMesh(pad, std({ color: "#fff", roughness: .4, side: T.DoubleSide }), 150), at = [...Array(150)].map(() => { const x = rnd(-13, 13); return [x, rnd(7, 21), rnd(.35, .95), rnd(TAU)]; }), o = new T.Object3D(); at.forEach((_, i) => pads.setColorAt(i, col.set(["#4a8a45", "#3a7440", "#6b9a4a"][i % 3]))); pads.receiveShadow = true; pads.frustumCulled = false; s.add(pads);
    const lotus = []; model("lotus").then(g => { for (let i = 0; i < 19; i++) { const k = rnd(.95, 1.4), f = stand(g.scene.clone(true), k); f.position.set(at[i][0], -k * .02, at[i][1]); f.rotation.y = rnd(TAU); s.add(f); lotus.push(f); } });
    const fog = mist(s, 12, () => V(rnd(-34, 34), rnd(.6, 3), rnd(-70, -14)), 13, "#fff2cc", .3), flock = birds(s, 12, V(0, 16, -40), 30, .5, "#5a6a5a");
    return { s, fov: 34, cam: p => [V(mix(-3, 3.5, p), mix(2.1, 4.4, p), mix(27, 23, p)), V(0, 2.8, -8)], tick(t, dt, p) {
      water.onTick(t); fog(t); flock(t); ship.position.set(((t * .55 + 14) % 60) - 30, sin(t * .9) * .05 - .15, -9); ship.rotation.set(sin(t * .7) * .012, .06, sin(t * .5) * .008);
      at.forEach(([x, z, r, a], i) => { o.position.set(x, .03 + sin(t * .9 + a * 3) * .02, z); o.rotation.set(0, a, 0); o.scale.setScalar(r); o.updateMatrix(); pads.setMatrixAt(i, o.matrix); }); pads.instanceMatrix.needsUpdate = true; lotus.forEach((f, i) => { f.rotation.z = sin(t * .8 + i) * .05; });
      palms.forEach(([x, y, z], i) => { for (let k = 0; k < 17; k++) { crown.position.set(x, y, z); crown.rotation.set(0, k / 17 * TAU * 2.6 + i, (k < 6 ? .55 : k < 12 ? .12 : -.35) + sin(t * 1.1 + i + k * .9) * .05); crown.scale.setScalar(.8 + (k % 3) * .1); crown.updateMatrix(); heads.setMatrixAt(i * 17 + k, crown.matrix); } }); heads.instanceMatrix.needsUpdate = true;
    } };
  },

  desert() {
    const sun = V(.28, .1, -.95), s = world({ top: "#2c2f63", mid: "#d8583e", low: "#ffab5c", sun, from: V(.75, .42, -.3), glow: "#ff8a3c", light: "#ffb27a", power: 3.6, ambient: .7, clouds: .6, haze: [60, 480], reach: 60 });
    const height = (x, z) => { const w = fbm(x * .012 + 5, z * .012, 3) * 60, r = 1 - abs(sin((x * .35 + z + w) * .035)), k = ease(clamp((abs(z + 20) - 7) / 34)); return r * r * 9 * mix(.22, 1, k) * (.4 + fbm(x * .02, z * .02 + 9, 3)) - 3 + (1 - k) * 2.6 + clamp((abs(z + 20) - 9) * .02); };
    const g = new T.PlaneGeometry(700, 500, 260, 200).rotateX(-PI / 2), p = g.attributes.position; g.translate(0, 0, -120); for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    add(s, g, std({ map: grain("#d08a4c", .06, 60, 44, (g, w, h) => { g.strokeStyle = "rgba(110,50,20,.2)"; g.lineWidth = 3; for (let y = 6; y < h; y += 13) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + sin(x / w * TAU * 2 + y) * 3); g.stroke(); } }), roughness: 1 }));
    const fort = new T.Group(), sand = rock(grain("#c98a4a", .17, 1, 1, blocks), 9), gold = std({ color: "#ffcf6b", metalness: 1, roughness: .3 }); fort.position.set(-70, 2, -200); s.add(fort);
    const f = new T.Group(), night = std({ color: "#3a1a10" }), lattice = rock(jali("#d59a58", "#4a2413"), 1.6, { bumpScale: 3 }), tooth = slab(ARCH(new T.Shape(), 1.5, 2.1), .7, 4), pane = arch(1.7, 3), rim = frame(2.6, 4, 1.7, 3, .5); add(f, box(150, 10, 40), sand);
    const row = (x0, x1, y, z) => { for (let x = x0 + .9; x < x1; x += 2.1) add(f, tooth, sand, x, y, z); };
    const balcony = (x, y, z, w = 5) => { add(f, box(w, .5, 2.4), sand, x, y, z + 1.1); add(f, new T.ConeGeometry(w * .5, 2.4, 4, 1).rotateX(PI).rotateY(PI / 4).scale(1, 1, .55), sand, x, y - 1.2, z + .7); add(f, box(w - .4, 1.3, .2), lattice, x, y + .5, z + 2.2); for (const q of [-1, -.33, .33, 1]) add(f, new T.CylinderGeometry(.16, .2, 3, 8).translate(0, 1.5, 0), sand, x + q * (w / 2 - .3), y + .5, z + 2.1); add(f, box(w + 1, .35, 3.2), sand, x, y + 3.5, z + 1.3); add(f, new T.SphereGeometry(w * .42, 20, 10, 0, TAU, 0, PI / 2).scale(1, .62, .5), sand, x, y + 3.8, z + 1.1); add(f, spire(.35), gold, x, y + 3.8 + w * .25, z + 1.1); add(f, box(w - .8, 3, .1), night, x, y + .5, z + .05); };
    for (let i = 0; i < 13; i++) { const x = -72 + i * 12, z = 20 + sin(i) * 3; add(f, new T.CylinderGeometry(5.6, 7.4, 21, 32).translate(0, 10.5, 0), sand, x, 0, z); for (const [y, r] of [[13.6, 6.35], [20.2, 6.1]]) add(f, new T.TorusGeometry(r, .34, 8, 40).rotateX(PI / 2), sand, x, y, z); add(f, new T.CylinderGeometry(6.3, 5.9, 1.4, 32).translate(0, 21, 0), sand, x, 0, z); for (let k = 0; k < 16; k++) { const q = new T.Group(); q.position.set(x, 21.6, z); q.rotation.y = k / 16 * TAU; f.add(q); add(q, tooth, sand, 0, 0, 5.5); } for (const a of [-.5, .1, .7]) { const q = new T.Group(); q.position.set(x, 16.2, z); q.rotation.y = a; f.add(q); add(q, arch(.7, 1.9), night, 0, 0, 5.98); } if (i < 12) { add(f, box(12, 15, 3), sand, x + 6, 0, 15); row(x + 1, x + 11, 15, 16.4); } }
    for (let i = 0; i < 26; i++) { const w = rnd(7, 13), h = rnd(14, 33), x = rnd(-60, 60), z = rnd(-14, 8); add(f, box(w, h, 12), sand, x, 8, z); add(f, box(w + .8, .7, 12.8), sand, x, 7.4 + h, z); row(x - w / 2, x + w / 2, 8 + h, z + 5.4); for (let y = 24; y < 5 + h; y += 5.4) for (let q = -w / 2 + 2.2; q <= w / 2 - 1.8; q += 3.4) { add(f, rim, sand, x + q, y, z + 5.9); add(f, pane, rnd() < .5 ? lattice : night, x + q, y, z + 6.06); } }
    for (const x of [-34, 6, 40]) { add(f, box(12, 33, 12), sand, x, 8, -2); add(f, box(13.2, .9, 13.2), sand, x, 40.2, -2); chhatri(f, 4, 6, sand, sand, gold, x, 41, -2); for (const y of [27, 33.5]) balcony(x, y, 4.1, 6); row(x - 6, x + 6, 41, 4); } fort.add(bake(f));
    const line = x => -20 + sin(x * .05) * 4, on = x => height(x, line(x)) - .04, pace = 1.05, gap = 6.6, loop = gap * 7;
    const team = []; model("camel").then(m => { for (let i = 0; i < 6; i++) { const h = i === 3 ? 2.2 : rnd(2.95, 3.2), o = clone(m.scene), c = new T.Group(); c.add(o); c.scale.setScalar(h); s.add(c); team.push([c, h, walker(o, GAITS.camel, i)]); } });
    // the man who leads them
    const man = new T.Group(), cloth = std({ color: "#f3e8d4", roughness: .9 }), skinTone = std({ color: "#6b4430", roughness: .7 }), pink = std({ color: "#c4125b", roughness: .8 }), limbs = []; s.add(man);
    const hip = new T.Group(); hip.position.y = .9; man.add(hip); add(hip, loft([[0, -.22, 0, .2], [0, .02, 0, .165], [0, .3, 0, .17], [0, .5, 0, .2], [0, .58, 0, .1], [0, .66, 0, .055]], 24, 16), cloth).scale.z = .72; add(hip, new T.SphereGeometry(.095, 18, 14), skinTone, 0, .76).scale.y = 1.2;
    for (const [r, y] of [[.1, .83], [.105, .875], [.085, .92]]) add(hip, new T.TorusGeometry(r * .8, .045, 8, 20).rotateX(PI / 2 + .12), pink, 0, y); add(hip, new T.SphereGeometry(.09, 14, 10), pink, 0, .9); add(hip, box(.09, .3, .012), pink, 0, .56, -.115).rotation.x = .1;
    const limb = (x, y, a, b, mat, end) => { const u = new T.Group(), v = new T.Group(); u.position.set(x, y, 0); v.position.y = -a[0]; u.add(v); hip.add(u); add(u, new T.CylinderGeometry(a[1], a[2], a[0], 12).translate(0, -a[0] / 2, 0), mat); add(u, new T.SphereGeometry(a[2], 12, 8), mat, 0, -a[0]); add(v, new T.CylinderGeometry(a[2], b[1], b[0], 12).translate(0, -b[0] / 2, 0), mat); end(v, b[0]); return [u, v]; };
    for (const x of [-.09, .09]) limbs.push(limb(x, 0, [.43, .1, .08], [.42, .055], cloth, (v, d) => add(v, box(.075, .05, .24), skinTone, 0, -d - .05, .05)));
    for (const x of [-.215, .215]) limbs.push(limb(x, .5, [.28, .055, .045], [.25, .032], cloth, (v, d) => add(v, new T.SphereGeometry(.038, 10, 8), skinTone, 0, -d - .03)));
    const step = (d, bend = 0) => { const w = d / 1.35 * TAU; limbs.forEach(([u, v], i) => { const a = w + (i % 2) * PI + (i > 1 ? PI : 0); if (i < 2) { u.rotation.x = -.42 * sin(a) - .06; v.rotation.x = .12 + .85 * max(0, cos(a)) ** 1.6; } else { u.rotation.x = -.3 * sin(a); v.rotation.x = -.35 - .15 * sin(a); } }); hip.position.y = .895 + .018 * cos(2 * w); hip.rotation.y = .07 * sin(w); };
    const flock = birds(s, 14, V(30, 46, -120), 60, 1.2, "#3a1c26"), dust = mist(s, 10, () => V(rnd(-50, 50), rnd(0, 3), rnd(-60, -8)), 14, "#ffb070", .2);
    return { s, fov: 30, cam: p => [V(mix(-9, 9, p), mix(4.4, 8, p), mix(12, 18, p)), V(mix(-2, 2, p), mix(4.8, 6, p), -40)], tick(t) {
      const place = (c, i) => { const d = t * pace - i * gap, x = ((d % loop) + loop) % loop - loop / 2; c.position.set(x, on(x), line(x)); c.rotation.y = PI / 2 - Math.atan(.2 * cos(x * .05)); return [d, x]; };
      step(place(man, 0)[0]); team.forEach(([c, h, walk], i) => { const [d, x] = place(c, i + 1), y = on(x); walk(d / h, t, f => (on(x + f * h) - y) / h); }); flock(t); dust(t); } };
  },

  himalaya() {
    const sun = V(.85, .28, .25), s = world({ top: "#2a5ca8", mid: "#9cc3e6", low: "#ffd9c4", sun, glow: "#ffd2a0", light: "#ffd9b0", power: 3.8, ambient: .75, clouds: .5, haze: [160, 1150], reach: 170 });
    const top = (x, z) => { let v = 0, a = 1, f = .0046, q = 1; for (let i = 0; i < 6; i++) { const n = 1 - abs(noise(x * f + 31 + i * 7, z * f + 11) * 2 - 1); v += n * n * a * q; q = n; a *= .5; f *= 2.05; } const d = clamp((-z - 60) / 420); return v * mix(34, 142, d) * (.25 + .75 * d) - 40 + 62 * Math.exp(-(((x - 95) / 120) ** 2 + ((z + 455) / 95) ** 2)) * (.6 + v * .5); };
    const g = new T.PlaneGeometry(1500, 700, 440, 230).rotateX(-PI / 2).translate(0, 0, -330), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, top(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const k = new T.Color(), hill = std({ roughness: .9 }); hill.onBeforeCompile = q => {
      q.vertexShader = "varying vec3 at, up3;\n" + q.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n at = position; up3 = normal;");
      q.fragmentShader = `varying vec3 at, up3;
        float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        float crag(vec2 p){ float v = 0., a = .55; for (int i = 0; i < 5; i++) { v += a * (1. - abs(n2(p) * 2. - 1.)); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return v; }
        vec2 lay(){ vec3 w = abs(normalize(up3)); return w.y > .62 ? at.xz : vec2(at.x + at.z * .6, at.y * 1.15 + at.z * .25); }
      ` + q.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        vec3 N = normalize(up3); vec2 L = lay() * .062; float c0 = crag(L), cx = crag(L + vec2(.035, 0.)), cy = crag(L + vec2(0., .035)); vec2 dent = vec2(cx - c0, cy - c0) * 15.;
        float bend = n2(at.xz * .022) * 9. + n2(at.xy * .05) * 3., rib = crag(vec2((at.x + bend) * .085, at.y * .017 + at.z * .012)), fine = crag(vec2((at.x + bend) * .33, at.y * .05));
        float steep = N.y + (rib - .72) * .62 + (fine - .7) * .22 + (n2(at.xz * .012) - .5) * .22, high = at.y + (c0 - .6) * 34.; float white = smoothstep(.36, .43, steep) * smoothstep(4., 20., high);
        vec3 stone = mix(vec3(.085, .075, .085), vec3(.3, .255, .235), smoothstep(.45, 1., fine)) * (.7 + .6 * n2(vec2(at.y * .55 + rib * 5., at.x * .02)));
        vec3 wood = mix(vec3(.018, .045, .025), vec3(.07, .115, .045), n2(at.xz * .9) * .6 + n2(at.xz * .21) * .5);
        diffuseColor.rgb = mix(mix(stone, vec3(.93, .945, .985), white), wood, 1. - smoothstep(-6., 7., high));`)
        .replace("#include <normal_fragment_maps>", `vec3 bent = normalize(N - vec3(dent.x, 0., dent.y) * mix(1., .34, white)); normal = normalize((viewMatrix * vec4(bent, 0.)).xyz);`); };
    add(s, g, hill);
    const clouds = mist(s, 26, () => V(rnd(-420, 420), rnd(-24, 2), rnd(-330, -90)), 54, "#ffffff", .5);
    // prayer flags, always in the order blue, white, red, green, yellow
    const print = paint(128, 128, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,.5)"; for (let y = 16; y < h - 14; y += 11) for (let x = 14; x < w - 14; x += rnd(6, 13)) g.fillRect(x, y, rnd(3, 8), 5); }), m = std({ map: print, side: T.DoubleSide, roughness: .8 }); m.onBeforeCompile = q => { q.uniforms.clock = clock; q.vertexShader = "uniform float clock;\n" + q.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; { float d = -position.y, w = clock * 5. + float(gl_InstanceID) * .8; transformed.z += d * (.35 + .3 * sin(w - d * 4. + position.x * 3.)); transformed.y += d * d * .12 * (1. + sin(w)); }"); };
    const flags = new T.InstancedMesh(new T.PlaneGeometry(1, 1.1, 8, 8).translate(0, -.55, 0), m, 96), o = new T.Object3D(); let i = 0; const rope = std({ color: "#5a4a3a" });
    for (const [a, b, dip] of [[V(-14, 10.5, -16), V(3, 4, -7), 2.4], [V(3, 4, -7), V(19, 13, -20), 3], [V(-14, 10.5, -16), V(19, 13, -20), 4.4]]) { const pts = [...Array(33)].map((_, j) => { const u = j / 32; return a.clone().lerp(b, u).setY(mix(a.y, b.y, u) - sin(u * PI) * dip); }); add(s, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .025, 5), rope); pts.slice(0, 32).forEach((q, j) => { o.position.copy(q).lerp(pts[j + 1], .5); o.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x), 0); o.scale.setScalar(a.distanceTo(b) / 40); o.updateMatrix(); flags.setMatrixAt(i, o.matrix); flags.setColorAt(i++, k.set(["#1f5fc4", "#ffffff", "#d0202e", "#1f8a4a", "#ffc21f"][j % 5])); }); }
    flags.frustumCulled = false; flags.castShadow = true; s.add(flags); add(s, new T.CylinderGeometry(.09, .13, 16, 8), std({ color: "#7a5a3a" }), 3, -4, -7);
    const flock = birds(s, 5, V(10, 30, -70), 40, 1.1, "#2a2026");
    return { s, fov: 40, cam: p => [V(mix(-4, 5, p), mix(6, 10, p), mix(9, 4, p)), V(mix(8, 14, p), mix(20, 26, p), -120)], tick(t) { clouds(t); flock(t); } };
  },

  ghats() {
    const sun = V(.45, .42, -.8), s = world({ top: "#070b22", mid: "#1a2450", low: "#4a3a62", sun, from: V(.5, .8, .3), glow: "#cfd8ff", light: "#a9b9ee", power: 1.9, ambient: 1.25, clouds: .35, stars: 1.6, haze: [30, 220], reach: 45 });
    const water = lake(500, 500, sun, { rough: 1.4, size: 3.4, color: 0x0a1430, shine: 0xbfcaff, speed: .3 }); s.add(water);
    const stone = rock(grain("#c0906a", .16, 1, 1, blocks), 5), wall = ["#d0935f", "#dfb891", "#b0634a"].map(c => rock(grain(c, .15, 1, 1, blocks), 4)), trim = std({ color: "#e6c9a4" }), glow = paint(256, 256, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * .72, 8, w / 2, h * .6, w * .72); q.addColorStop(0, "#fff0b8"); q.addColorStop(.4, "#ffb850"); q.addColorStop(1, "#b4501a"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "#4a2412"; for (const x of [w * .25, w * .5, w * .75]) g.fillRect(x - 5, 0, 10, h); for (const y of [h * .33, h * .66]) g.fillRect(0, y - 5, w, 10); }), warm = new T.MeshBasicMaterial({ map: glow }), night = rock(jali("#6a5060", "#120c18"), 1.1, { bumpScale: 1 }), gold = std({ color: "#ffcf6b", metalness: 1, roughness: .3, emissive: "#7a4a10", emissiveIntensity: .5 }), g = new T.Group();
    warm.userData.tile = 1.3; warm.color.multiplyScalar(1.5);
    g.rotation.y = .42; g.position.set(-12, 0, -30); for (let i = 0; i < 15; i++) { add(g, box(150, .55, 3), stone, 0, -.5 + i * .55, -i * 1.15); add(g, box(150, .09, 3.06), trim, 0, -.04 + i * .55, -i * 1.15 + .03); }
    for (const x of [-52, -27, -3, 21, 46]) { add(g, new T.CylinderGeometry(2.6, 2.9, 5.2, 8), stone, x, 1.6, -3.4); add(g, new T.CylinderGeometry(2.8, 2.8, .25, 8), trim, x, 4.25, -3.4); }
    const tooth = slab(ARCH(new T.Shape(), .62, .8), .2, 4), tower = (r, h) => { const l = lathe([[r, 0], [r * .98, h * .2], [r * .86, h * .45], [r * .6, h * .72], [r * .28, h * .92], [r * .3, h * .95], [0, h]], 40), p = l.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .09 * cos(a * 8) + .025 * sin(p.getY(i) * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } l.computeVertexNormals(); return l; };
    const rings = (r, h, m, x, y, z) => { for (let i = 1; i < 9; i++) { const u = i / 10, k = u < .45 ? mix(1, .86, u / .45) : mix(.86, .6, (u - .45) / .27); if (u > .72) break; add(g, new T.TorusGeometry(r * k * 1.07, r * .035, 6, 32).rotateX(PI / 2), trim, x, y + h * u, z); } add(g, new T.CylinderGeometry(r * .42, r * .3, r * .22, 20), trim, x, y + h * .95, z); };
    for (let i = 0; i < 17; i++) { const x = -68 + i * 8.5, h = rnd(7, 15), w = rnd(6.5, 8.6), m = wall[i % 3]; if (i % 4 === 2) { add(g, box(7, 5, 7), m, x, 7.4, -21); add(g, tower(3.2, 15), m, x, 12.2, -21); rings(3.2, 15, m, x, 12.2, -21); add(g, frame(4.2, 4.8, 2.6, 3.8, .7), trim, x, 7.4, -17.5); add(g, box(7.5, .4, 7.5), trim, x, 12.1, -21); add(g, spire(.7), gold, x, 27, -21); for (const q of [-3.4, 3.4]) add(g, tower(1.1, 6), m, x + q, 12.2, -18.4); add(g, arch(2.6, 3.8), warm, x, 7.5, -17.45); } else { add(g, box(w, h, 8), m, x, 7.2, -21); add(g, box(w + .5, .35, 8.6), trim, x, 7.2 + h, -21); add(g, box(w + .15, .16, 8.2), trim, x, 10.55, -21); for (let q = -w / 2 + .5; q < w / 2; q += .95) add(g, tooth, m, x + q, 7.5 + h, -17); if (h > 9) { add(g, box(2.6, .3, 1.5), trim, x, 13.95, -16.4); add(g, box(2.4, .8, .1), night, x, 14.2, -15.75); for (const q of [-1.15, 1.15]) add(g, box(.14, 2.6, .14), trim, x + q, 14.2, -15.75); add(g, box(3, .2, 1.8), trim, x, 16.75, -16.3); } for (let f = 0; f < floor(h / 3.4); f++) for (let k = -1; k <= 1; k++) { add(g, frame(1.9, 2.8, 1.2, 2.1, .3, .2), trim, x + k * 2.2, 7.5 + f * 3.4, -17.1); add(g, arch(1.2, 2.1), rnd() < .62 ? warm : night, x + k * 2.2, 7.7 + f * 3.4, -16.92); } if (i % 3 === 0) chhatri(g, 1.3, 1.8, m, m, gold, x, 7.2 + h, -19); } }
    for (let i = 0; i < 13; i++) { const x = rnd(-60, 60), k = floor(rnd(2, 8)); add(g, new T.CylinderGeometry(.05, .05, 2.6, 6).translate(0, 1.3, 0), stone, x, k * .55, -k * 1.15); const c = add(g, new T.ConeGeometry(1.7, .6, 14, 1, true), std({ color: ["#c4722a", "#a5342a", "#d9a441"][i % 3], side: T.DoubleSide }), x, k * .55 + 2.6, -k * 1.15); c.rotation.z = .12; } s.add(bake(g));
    const posts = new T.InstancedMesh(new T.SphereGeometry(.09, 8, 6).scale(1, 1.5, 1), new T.MeshBasicMaterial({ color: new T.Color("#ffc46a").multiplyScalar(2) }), 150), spot = new T.Object3D(), far = V(0, 0, 0); g.updateMatrixWorld(true); for (let i = 0; i < 150; i++) { const k = 1 + (i % 6) * 2; far.set(-56 + floor(i / 6) * 4.6 + (i % 6) * .4, .12 + k * .55, -k * 1.15 + 1.3).applyMatrix4(g.matrixWorld); spot.position.copy(far); spot.updateMatrix(); posts.setMatrixAt(i, spot.matrix); } posts.frustumCulled = false; s.add(posts);
    // boats and hundreds of floating lamps
    const hull = new T.SphereGeometry(1, 28, 10, 0, TAU, PI / 2, PI / 2), hp = hull.attributes.position; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i); hp.setXYZ(i, x * 3.6, hp.getY(i) * .75 + abs(x) ** 3 * .75, hp.getZ(i) * .95 * (1 - abs(x) ** 3 * .55)); } hull.computeVertexNormals(); const boats = [[-9, -11, .5], [7, -17, .2], [15, -9, -.3]].map(([x, z, r], i) => add(s, hull, std({ color: ["#2a5a8a", "#8a2a2a", "#3a6a4a"][i], side: T.DoubleSide }), x, .5, z, r));
    const N = 230, bowl = new T.InstancedMesh(lathe([[.05, 0], [.2, .03], [.27, .13], [.24, .13], [.12, .06], [0, .05]], 14), std({ color: "#b0522a", emissive: "#ff7a1a", emissiveIntensity: .55 }), N), at = [...Array(N)].map(() => [rnd(-24, 24), rnd(-22, 9), rnd(TAU), rnd(.7, 1.3)]), o = new T.Object3D(), pos = new Float32Array(N * 3); bowl.frustumCulled = false; s.add(bowl);
    const fg = new T.BufferGeometry(); fg.setAttribute("position", new T.BufferAttribute(pos, 3)); const flame = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { clock, px: { value: 1 } }, vertexShader: "uniform float clock, px; varying float f; void main(){ f = .8 + .2 * sin(clock * 11. + position.x * 40.) * sin(clock * 7. + position.z * 30.); vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = px * 1.5 * f / -p.z; }", fragmentShader: "varying float f; void main(){ vec2 p = (gl_PointCoord - .5) * 2.; p.y += .1; float g = exp(-dot(p, p) * 6.) * .42; vec2 q = vec2(p.x * 7., p.y * 3.4 + .2); float c = smoothstep(1., .1, length(vec2(q.x * (1. + max(0., -q.y) * 1.2), q.y))); gl_FragColor = vec4(vec3(1., .5, .14) * g + vec3(1.6, 1.15, .55) * c, 1.) * f * smoothstep(1., .6, length(p)); }" });
    const points = new T.Points(fg, flame); points.frustumCulled = false; s.add(points); for (const [x, y, z, k] of [[-6, 1, 0, 22], [6, 1, 1, 22], [-16, 4, -19, 120], [2, 5, -27, 150], [18, 5, -33, 150]]) { const l = new T.PointLight("#ff9a3c", k, k > 50 ? 34 : 18, 1.7); l.position.set(x, y, z); s.add(l); }
    const smoke = mist(s, 9, () => V(rnd(-34, 24), rnd(1, 5), rnd(-32, -16)), 9, "#8a7aa8", .22);
    return { s, fov: 36, cam: p => [V(mix(5, 0, p), mix(3.4, 2.2, p), mix(17, 13, p)), V(-3, mix(5, 4.4, p), -22)], tick(t) { water.onTick(t); smoke(t); flame.uniforms.px.value = renderer.domElement.height; boats.forEach((b, i) => { b.rotation.x = sin(t * .8 + i) * .05; b.position.y = .5 + sin(t * .7 + i * 2) * .06; }); at.forEach(([x, z, a, k], i) => { const y = sin(t * .9 + a * 5) * .03; o.position.set(((x + t * .22 * k + 24) % 48) - 24, y, z + sin(t * .15 + a) * .7); o.rotation.y = a + t * .1; o.updateMatrix(); bowl.setMatrixAt(i, o.matrix); pos.set([o.position.x, y + .26, o.position.z], i * 3); }); bowl.instanceMatrix.needsUpdate = true; fg.attributes.position.needsUpdate = true; } };
  },
};

// ---------- the arch that opens onto the next place
const next = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 2 });
const door = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: next.texture }, k: { value: 0 }, aspect: { value: 1 } },
  vertexShader: "varying vec2 uv2; void main(){ uv2 = uv; gl_Position = vec4(position.xy, 0., 1.); }",
  fragmentShader: `varying vec2 uv2; uniform sampler2D map; uniform float k, aspect;
    float inside(vec2 p, float w){ float base = w * 1.15; if (p.y < base) return w - abs(p.x); float u = (p.y - base) / (w * 1.25); if (u > 1.) return -1.; float e = w * (sqrt(max(0., 1. - pow(u, 1.5))) * (1. - .1 * u) - .05 * abs(sin(u * 12.5)) * (1. - u)); return e - abs(p.x); }
    void main(){ vec2 p = vec2((uv2.x - .5) * aspect, uv2.y); float w = k * k * max(aspect, .9) * 1.15 + k * .06, d = inside(p + vec2(0., w * .12), w), px = .0016;
      vec3 c = texture2D(map, uv2).rgb; float rim = w * .035 + .004; c = mix(vec3(1., .62, .16) * 1.1, c, smoothstep(rim * .55, rim * .55 + px, d)); c = mix(vec3(.42, .03, .06), c, step(rim * .2, abs(d - rim * .8)) );
      gl_FragColor = vec4(c, smoothstep(-px, px, d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const screen = new T.Scene(); const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), door); sheet.frustumCulled = false; screen.add(sheet);

// ---------- running it
const sections = [...document.querySelectorAll("[data-place]")].map(el => ({ el, name: el.dataset.place, place: null })), camera = new T.PerspectiveCamera(30, 1, .1, 4000), label = document.getElementById("place");
let W = 0, H = 0, VH = 0, BAR = 0, quality = min(devicePixelRatio, 1.5), slow = .012, since = 0, t = 12, before = 0, shown = -1, resize = false;
function size() { W = canvas.clientWidth; H = canvas.clientHeight; VH = innerHeight; BAR = canvas.getBoundingClientRect().top; renderer.setPixelRatio(quality); renderer.setSize(W, H, false); next.setSize(W * quality, H * quality); door.uniforms.aspect.value = W / H; stale = 2; }
addEventListener("resize", size); size(); let moved = -1e9; addEventListener("scroll", () => { stale = 2; moved = performance.now(); }, { passive: true });
const build = i => { const s = sections[i]; if (s && !s.place && !s.broken) try { s.place = PLACES[s.name](); } catch (e) { s.broken = true; console.warn(`${s.name} is not shown:`, e); } return s?.place; };
function look(place, p) {
  const [from, at] = place.cam(calm ? .5 : clamp(p)), a = W / H;
  camera.aspect = a; camera.near = place.near || .1; camera.fov = place.fov * (a < 1 ? 1 + (1 - a) * .75 : a < 1.5 ? 1 + (1.5 - a) * .2 : 1); camera.position.copy(from); camera.lookAt(at);
  camera.updateProjectionMatrix();
  place.s.userData.dome.position.copy(camera.position);
}
const covers = [...document.querySelectorAll(innerWidth > 900 ? ".full, footer" : ".copy, .full, footer")];
const covered = () => { const c = canvas.getBoundingClientRect(); return covers.some(el => { const r = el.getBoundingClientRect(); return r.top <= c.top && r.bottom >= c.bottom; }); }; // nothing to see, so nothing to draw
function draw(ms) {
  const dt = calm ? 0 : clamp(ms / 1000 - before, 0, .06); before = ms / 1000; if (calm && stale-- <= 0) return;
  if (resize) { resize = false; size(); } // before drawing: this empties the canvas, so after drawing it would show as a blink
  t += dt; clock.value = t;
  const rects = sections.map(s => s.el.getBoundingClientRect()); let i = 0; while (i < rects.length - 1 && rects[i + 1].top <= BAR + 1) i++;
  const loud = self.voiceLevel?.() || 0, part = j => (VH - rects[j].top) / (VH + rects[j].height), a = !sections[i].place && shown >= 0 && performance.now() - moved < 160 ? null : build(i), open = i + 1 < rects.length ? clamp((VH - rects[i + 1].top) / (VH - BAR)) : 0;
  if (!a || covered()) return;
  a.s.userData.dome.material.uniforms.t.value = t; a.tick(t, dt, part(i), loud); look(a, i ? part(i) : clamp(-rects[0].top / rects[0].height)); renderer.setRenderTarget(null); renderer.autoClear = true; renderer.render(a.s, camera);
  const b = open > .001 && sections[i + 1].place; if (b) { b.s.userData.dome.material.uniforms.t.value = t; b.tick(t, dt, part(i + 1), loud); look(b, part(i + 1)); renderer.setRenderTarget(next); renderer.render(b.s, camera); renderer.setRenderTarget(null); door.uniforms.k.value = open; renderer.autoClear = false; renderer.render(screen, camera); }
  const now = open > .55 ? i + 1 : i; if (now !== shown) { shown = now; prepare(now + 1); slow = .012; since = ms; const q = sections[now].quality || min(devicePixelRatio, 1.5); if (q !== quality) { quality = q; resize = true; } label.textContent = sections[now].el.dataset.name; sections.forEach((s, j) => { const h = s.place?.s.userData.sun.shadow; if (h?.map && abs(j - now) > 1) { h.map.dispose(); h.map = null; } }); } // far places give their shadow memory back
  // draws less sharply only where this machine can't keep up; loading pauses and the moment between two places don't count
  if (dt && dt < .055 && !b && ms - since > 1500) { slow = slow * .97 + dt * .03; const least = slow > .034 ? .8 : min(devicePixelRatio, 1.3); if (slow > .0205 && quality > least) { sections[now].quality = quality = max(least, quality * min(.88, (.0167 / slow) ** .5)); slow = .012; since = ms; resize = true; } }
}
canvas.addEventListener("webglcontextlost", () => canvas.classList.remove("on"));
canvas.addEventListener("webglcontextrestored", () => { pmrem = new T.PMREMGenerator(renderer); sections.forEach(s => { s.place = null; s.ready = false; }); stale = 9; canvas.classList.add("on"); });
// Prepares only the place after the one on screen, in small steps, so that reading and scrolling never stop for it.
// Each is drawn once, very small, so its pictures and shapes are already on the graphics chip.
let queue = Promise.resolve();
function prepare(i) { const s = sections[i]; if (s && !s.ready) { s.ready = true; queue = queue.then(() => warm(s, i)).catch(e => console.warn(`${s.name} was not prepared:`, e)); } }
async function warm(s, i) {
  const rest = ms => new Promise(r => setTimeout(r, ms)), place = build(i); if (!place) return;
  await rest(60); await Promise.all(Object.values(files)); await rest(60); // its animals, once they have arrived
  for (const target of [null, next]) { renderer.setRenderTarget(target); const compiled = renderer.compileAsync(place.s, camera); renderer.setRenderTarget(null); await compiled; await rest(30); }
  const pictures = new Set(); place.s.traverse(o => [o.material].flat().forEach(m => m && Object.values(m).forEach(v => v?.isTexture && pictures.add(v))));
  for (const p of pictures) { renderer.initTexture(p); await rest(16); }
  const tiny = new T.WebGLRenderTarget(32, 32, { type: T.HalfFloatType }), shapes = [];
  place.s.traverse(o => { if (o.isLight) o.layers.enable(1); else if (o.isMesh || o.isPoints || o.isSprite || o.isLine) shapes.push(o); });
  while (shapes.length) { // a few shapes at a time
    const some = shapes.splice(0, 3); some.forEach(o => o.layers.enable(1)); camera.layers.set(1);
    place.tick(t, 0, 0, 0); look(place, 0); renderer.autoClear = true; renderer.setRenderTarget(tiny); renderer.render(place.s, camera); renderer.setRenderTarget(null);
    camera.layers.set(0); some.forEach(o => o.layers.disable(1)); await rest(16);
  }
  stale = 2; tiny.dispose();
}
{ // the place on screen first, as soon as it can be drawn; that then asks for the next one
  let i = 0; while (i < sections.length - 1 && sections[i + 1].el.getBoundingClientRect().top <= BAR + 1) i++;
  const s = sections[i], place = build(i); s.ready = true;
  queue = (place ? renderer.compileAsync(place.s, camera) : queue).catch(() => {}).then(() => { renderer.setAnimationLoop(draw); canvas.classList.add("on"); }).then(() => new Promise(r => setTimeout(r, 1200)));
}
self.journey = { sections, quality: () => quality, pace: () => slow }; // for checking in the console
