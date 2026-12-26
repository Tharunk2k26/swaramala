// Playing clips (home), working out bills (prices), copying code (models).
{
const $ = id => document.getElementById(id);
const num = n => n.toLocaleString("en-IN"), rs = n => "₹" + num(n);

$("links").onclick = e => e.currentTarget.hidePopover?.(); // the phone menu closes on links within the page

if ($("play") && typeof CLIPS !== "undefined") { // a top-level const is not a property of window
// One sentence, and you change who says it: tap a bead for the language; choosing a model or a voice appears once there is more than one.
const button = $("play"), beads = [...document.querySelectorAll("#mala button")], calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const WHEN = { next: "is next, after Hindi.", later: "is planned, after the first six languages." };
let language = "Hindi", audio = null;
const chosen = name => document.querySelector(`[name=${name}]:checked`)?.value;
const clips = () => CLIPS.models.flatMap(m => m.clips.map(c => ({ ...c, model: m.name }))).filter(c => c.language === language);
const clip = () => clips().find(c => c.model === chosen("model") && c.voice === chosen("voice"));
const clock = s => Math.floor(Math.round(s) / 60) + ":" + String(Math.round(s) % 60).padStart(2, "0");
const sound = c => new Audio().canPlayType('audio/mp4; codecs="mp4a.40.2"') ? c.src : c.wav; // the small file where it can be played
const ready = {}; // each clip fetched whole in advance: Safari won't stream from a host that ignores range requests, and play starts at once
const whole = c => fetch(sound(c)).then(r => r.ok && r.blob()).then(b => { if (b) ready[c.src] = URL.createObjectURL(b); }).catch(() => {});
CLIPS.models.flatMap(m => m.clips).forEach(whole);
let sounding = null, take = null; // the clip being played, and the conversation's stage if it is that
function stop() {
  const was = audio; audio = null; was?.pause();
  for (const b of document.querySelectorAll("[data-was]")) { b.classList.remove("on"); b.setAttribute("aria-label", b.dataset.was); delete b.dataset.was; }
  if (take) rest(was);
  take = null;
}
function start(c = clip(), place = null, from = 0) {
  stop(); sounding = c; take = place;
  const mine = audio = new Audio(ready[c.src] || sound(c)), knob = place ? $("call") : button;
  const failed = () => { if (audio === mine) { stop(); (place ? $("told") : $("note")).textContent = "The clip didn’t load. Press play to try again."; } };
  knob.classList.add("on"); knob.dataset.was = knob.getAttribute("aria-label"); knob.setAttribute("aria-label", place ? "Pause" : "Stop"); $("note").textContent = "";
  mine.onended = mine.onpause = () => { // a phone call or unplugged headphones pause it
    if (audio !== mine) return;
    const heard = mine.ended || mine.currentTime > mine.duration - .3; stop(); if (place && heard) tell(true);
  };
  mine.onerror = failed;
  if (from) mine.readyState ? mine.currentTime = from : mine.addEventListener("loadedmetadata", () => { mine.currentTime = from; }, { once: true }); // not before it knows its length
  mine.play().catch(failed); wake();
}
function offer(name, values) { // keeps the earlier choice where it still exists
  const box = $("pick-" + name), at = Math.max(0, values.indexOf(chosen(name)));
  box.hidden = values.length < 2; // nothing to choose
  box.querySelectorAll("label").forEach(l => l.remove());
  box.insertAdjacentHTML("beforeend", values.map((v, i) => `<label><input type="radio" name="${name}" value="${v}" ${i === at ? "checked" : ""}><span>${v}</span></label>`).join(""));
}
const models = () => offer("model", [...new Set(clips().map(c => c.model))]), voices = () => offer("voice", clips().filter(c => c.model === chosen("model")).map(c => c.voice));
function show() {
  const c = clip(), l = CLIPS.languages[language], bead = beads.find(b => b.value === language);
  beads.forEach(b => b.setAttribute("aria-pressed", b === bead));
  button.disabled = !c; $("at").parentNode.style.visibility = c ? "" : "hidden"; $("say").lang = bead.firstChild.lang; $("say").textContent = c ? l.say : bead.dataset.own;
  $("name").textContent = c ? `${language} · ${bead.dataset.own}` : language; $("means").textContent = c ? l.means : `${language} ${WHEN[bead.dataset.when]}`; $("long").textContent = clock(c ? c.env.length / 25 : 0);
}
function change(refill) { const was = audio && !take; stop(); refill(); show(); if (was && clip()) start(); } // carry on in the new voice
$("pick-model").onchange = () => change(voices);
$("pick-voice").onchange = () => change(() => {});
$("mala").onclick = e => { const b = e.target.closest("button"); if (b) { change(() => { language = b.value; models(); voices(); }); tap = { from: beads.indexOf(b), at: performance.now() }; wake(); } };
button.onclick = () => audio && !take ? stop() : start();
beads.forEach(b => { if (CLIPS.languages[b.value]) b.dataset.when = "now"; });
models(); voices(); show();
new IntersectionObserver(([e]) => $("mala").classList.toggle("away", !e.isIntersecting)).observe($("mala")); // the wave rests when out of sight
for (const name of document.querySelectorAll(".wall a")) name.onclick = () => beads.find(b => b.value === name.dataset.lang).click(); // a name in the list finds its bead
// How a voice is copied, on one line across the whole screen: the bar that Hindi letters hang from, and the voice itself. Speech crosses it
// from left to right as a thread that coils as high as the voice is loud. After a recording the words fall away and the thread winds itself into
// a spiral, shaped by that voice, which then rolls through words that were already waiting and unwinds over them: the copy. Everything drawn follows from the second being played.
const T = CLIPS.talk, stage = $("stage"), cv = $("voice"), g = cv.getContext("2d");
const SHINE = { gold: [240, 176, 62], She: [246, 122, 98], He: [72, 150, 236], ink: [92, 92, 122], pale: [186, 184, 226] }; // each colour's lit side
const TONE = { gold: [201, 138, 10], She: [206, 38, 84], He: [59, 53, 184], ink: [23, 23, 43], pale: [196, 196, 212] };
const BAR = [.599, .072, .413]; // of the font's size: how far above the baseline the letters' bar is, how thick, and how far above it the text's box begins
let W = 0, H = 0, Y = 0, tall = 0, passes = [], peaks = null, levels = null, held = 0, resume = 0, over = 0, until = 0, caught = -1, hover = -1, chart = [];
const STEP = 3; // pixels between the heights that are worked out
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)), mix = (a, b, k) => a + (b - a) * k, soft = k => k * k * (3 - 2 * k);
const blend = (a, b, k) => a.map((v, n) => Math.round(mix(v, b[n], k))), css = (c, a = 1) => `rgba(${c},${a})`;
const known = t => t.real && !t.hidden, tone = t => known(t) ? TONE.gold : TONE[t.who];
const high = k => peaks && k < peaks.length ? parseInt(peaks[k], 36) / 35 : 0;
const loud = (a, b) => { a *= T.fine; b *= T.fine; const k = Math.floor(a); if (b - a < 1) return mix(high(k), high(k + 1), a - k); let v = 0; for (let n = k; n < b; n++) v = Math.max(v, high(n)); return v; };
const along = (ks, v, from, to) => { let k = 1; while (k < ks.length - 1 && ks[k][from] < v) k++; const a = ks[k - 1], b = ks[k]; return a[to] + clamp((v - a[from]) / (b[from] - a[from] || 1)) * (b[to] - a[to]); };
function cut(words, wide, gap, room) { // a sentence into as few pieces as fit the screen, broken at its commas where that is possible
  const best = [{ cost: 0 }];
  for (let b = 1; b <= words.length; b++) for (let a = b - 1, w = -gap; a >= 0; a--) {
    w += wide[a] + gap; if (w > room && a < b - 1) break;
    const cost = best[a].cost + .7 + (w / room) ** 2 + (a && !/[,।?!]$/.test(words[a - 1]) ? .4 : 0);
    if (!best[b] || cost < best[b].cost) best[b] = { cost, a };
  }
  const out = []; for (let b = words.length; b; b = best[b].a) out.unshift([best[b].a, b]); return out;
}
function lay() { // hangs every piece of every sentence on the line, and works out when the voice is where
  W = stage.clientWidth; H = stage.clientHeight; Y = Math.round(H * .56); tall = H * .36; inks = {};
  const dense = Math.min(2, devicePixelRatio), small = W < 760, room = W * (small ? .9 : .84), least = clamp(W * .042, 34, 62), most = clamp(W * .072, 50, 112);
  cv.width = W * dense; cv.height = H * dense; g.setTransform(dense, 0, 0, dense, 0, 0); g.font = '500 100px "Anek Devanagari"';
  const gap = g.measureText(" ").width; passes = [];
  T.turns.forEach((t, turn) => {
    const words = t.say.split(" "), wide = words.map(w => g.measureText(w).width);
    cut(words, wide, gap, room / least * 100).forEach(([a, b], k, all) => {
      const w = wide.slice(a, b).reduce((s, v) => s + v, (b - a - 1) * gap), text = words.slice(a, b).map(w => `<i>${w}</i>`).join(" ");
      passes.push({ turn, a, b, first: !k, last: k === all.length - 1, size: Math.min(most, room / w * 100), html: `<div class="pass${known(t) ? " real" : ""}" style="--me:${known(t) ? "var(--ink)" : css(tone(t))}"><span class="ghost">${text}</span><span>${text}</span></div>` });
    });
  });
  $("passes").innerHTML = passes.map(p => p.html).join("");
  passes.forEach((p, n) => {
    p.el = $("passes").children[n]; p.el.style.fontSize = p.size + "px"; p.wide = p.el.offsetWidth; p.left = (W - p.wide) / 2; p.el.style.left = p.left + "px"; p.el.style.top = Y - BAR[2] * p.size + "px";
    const t = T.turns[p.turn], was = passes[n - 1], before = was && T.turns[was.turn], times = t.words.slice(p.a, p.b); p.from = times[0][0]; p.to = times.at(-1)[1];
    p.copy = p.first && !!before?.copied; p.in = !was ? 0 : !p.first ? (was.to + p.from) / 2 : before.to + (p.copy ? 1.2 : .16);
    p.home = small ? 54 : W * .075; const begin = p.copy ? p.home : p.first ? -60 : p.left - 30;
    p.path = [[p.in, begin], ...(p.copy ? [[p.from - .35, begin]] : []), ...[...p.el.firstChild.children].flatMap((w, k) => [[times[k][0], p.left + w.offsetLeft], [times[k][1], p.left + w.offsetLeft + w.offsetWidth]]), [p.to + .35, W + 80]];
  });
  passes.forEach((p, n) => p.out = passes[n + 1]?.in ?? Infinity);
  string();
}
const calmly = (v, wide) => { let out = v; for (let n = 0; n < 2; n++) { let sum = 0; const run = [0, ...out.map(x => sum += x)]; out = out.map((_, k) => { const a = Math.max(0, k - wide), b = Math.min(out.length, k + wide + 1); return (run[b] - run[a]) / (b - a); }); } return out; };
function string() { // how high the thread stands at each step along the screen, from how loud the voice was when it passed
  for (const p of passes) {
    p.when = Array.from({ length: Math.ceil(W / STEP) + 2 }, (_, k) => along(p.path, k * STEP, 1, 0));
    p.high = calmly(p.when.map((a, k) => a >= p.from - .08 && a <= p.to + .15 ? loud(a - .012, (p.when[k + 1] ?? a) + .012) : 0), 8).map(v => v ** 1.1);
  }
  const each = STEP / W * T.seconds; chart = calmly(Array.from({ length: Math.ceil(W / STEP) + 2 }, (_, k) => loud(k * each, (k + 1) * each)), 3);
}
const shapes = {};
function shape(who) { // the shape of a voice: how strong each of its notes is on average in that person's recording, the higher the further from the middle
  if (shapes[who] || !levels) return shapes[who] || [];
  const t = T.turns.find(t => t.who === who && t.copied), sum = Array(T.bands).fill(0);
  for (let f = Math.floor(t.from * 25); f < t.to * 25; f++) if (loud(f / 25, f / 25 + .04) > .15) for (let b = 0; b < T.bands; b++) sum[b] += parseInt(levels[f * T.bands + b], 36);
  const top = Math.max(...sum), low = Math.min(...sum), n = W < 760 ? 23 : 41; sum.splice(0, sum.indexOf(top)); // the strongest note stands in the middle
  return shapes[who] = Array.from({ length: n }, (_, k) => { const u = Math.abs(k - (n - 1) / 2) / ((n - 1) / 2) * (sum.length - 1), a = Math.floor(u); return .06 + .94 * ((mix(sum[a], sum[Math.min(a + 1, sum.length - 1)], u - a) - low) / (top - low)) ** 1.7; });
}
let inks = {}; // made once for each colour and strength
function ink(c, a = 1) { const key = c + "/" + a.toFixed(2); return inks[key] ||= [[0, .35], [.25, 1], [1, 1]].reduce((f, [at, k]) => (f.addColorStop(at, css(c, k * a)), f), g.createLinearGradient(0, Y, 0, Y - tall)); } // faint near the letters
// The voice as a band of fine silk strands, twisting along the line from x = a to b like a spiral seen from the side. high(x): how high it stands.
// loop: the length of one twist; span: how far around it the band reaches; lean: how far each twist leans over. The far side is paler than the near.
function silk(a, b, high, { loop, strands, span = 1.6, lean = .34, spin = 0, name, alpha = 1, thin = 1 }) {
  const fine = clamp(loop / 50, .7, 2.5);
  for (let n = 0; n < strands; n++) {
    const l = n / Math.max(1, strands - 1), depth = [0, 1, 2, 3].map(() => new Path2D()); let was = -1, x0, y0;
    for (let x = a; x < b + fine; x += fine) {
      const q = Math.min(x, b), h = high(q), turn = q / loop * 2 * Math.PI - spin + l * span, px = q + lean * loop * clamp(h / (loop * .3)) * Math.sin(turn), py = Y - h * (1 + Math.cos(turn)) / 2;
      const k = Math.min(3, Math.floor((Math.sin(turn) + 1) * 2)); if (k !== was) { depth[k].moveTo(x0 ?? px, y0 ?? py); was = k; } depth[k].lineTo(px, py); x0 = px; y0 = py;
    }
    const c = blend(TONE[name], SHINE[name], l); g.lineWidth = thin; depth.forEach((path, k) => { g.strokeStyle = ink(c, [.3, .48, .7, .92][k] * alpha); g.stroke(path); });
  }
}
const ROUNDS = 4;
function reel(who, x, rounds, size, rolled, alpha) { // a voice wound up: the same silk in a spiral that rests on the line at x, its outer end lying on the line. Its outline is that voice's own
  const own = shape(who), n = own.length; if (!n || rounds < .05) return;
  const form = own.map((_, k) => { let sum = 0; for (let d = -4; d <= 4; d++) sum += own[(k + d + n) % n] * (5 - Math.abs(d)); return sum / 25; });
  const edge = a => { const q = ((a / (2 * Math.PI)) % 1 + 1) % 1 * n, k = Math.floor(q); return .84 + .26 * mix(form[k], form[(k + 1) % n], q - k); };
  const R = size * rounds / ROUNDS, strands = W < 760 ? 6 : 10, steps = Math.ceil(rounds * 46), cy = Y - R * edge(Math.PI / 2 - rolled);
  for (let s = 0; s < strands; s++) {
    const l = s / strands, path = new Path2D();
    for (let k = 0; k <= steps; k++) { const u = k / steps, a = Math.PI / 2 - (1 - u) * rounds * 2 * Math.PI, r = R * u ** 1.25 * (1 - l * .3 * clamp((1 - u) * rounds * 3)) * edge(a - rolled); path.lineTo(x + r * Math.cos(a), cy + r * Math.sin(a)); }
    const c = blend(TONE[who], SHINE[who], l), f = g.createRadialGradient(x, cy, R * .08, x, cy, R * .8); f.addColorStop(0, css(c, 0)); f.addColorStop(1, css(c, alpha * (1 - .5 * l))); // it fades towards its heart
    g.lineWidth = W < 760 ? .9 : 1.1; g.strokeStyle = f; g.stroke(path);
  }
}
function drawPass(p, s, gone = 0) {
  const t = T.turns[p.turn], real = known(t), x = along(p.path, s, 0, 1), dx = calm ? 0 : soft(gone) * W * .5, a = 1 - gone, thick = Math.max(2, p.size * BAR[1] * .5);
  const copied = t.copied && p.last ? clamp((s - t.to - .05) / 1.1) : 0, turned = soft(clamp((copied - .55) / .45)), colour = blend(tone(t), TONE[t.who], turned);
  g.fillStyle = css(real ? TONE.ink : colour, a * (1 - copied)); g.fillRect(dx, Y - thick / 2, Math.min(x, W), thick); // the line the voice has drawn so far
  const small = W < 760, big = small ? 46 : clamp(H * .115, 60, 104), name = real ? "gold" : t.who, spin = calm ? 0 : s * 3.2, end = Math.min(x, W + 40);
  const high = q => { // rises as the voice passes, then settles a little
    const k = clamp(q / STEP, 0, p.high.length - 1), n = Math.floor(k), age = s - mix(p.when[n], p.when[Math.min(n + 1, p.when.length - 1)], k - n);
    return mix(p.high[n], p.high[Math.min(n + 1, p.high.length - 1)], k - n) * tall * (calm ? 1 : clamp(age / .16) * (1.12 - .12 * clamp(age / .5)) * (1 - .22 * clamp((age - .5) / 1.8)));
  };
  const look = { loop: small ? 72 : 124, strands: small ? 12 : 18, spin, alpha: a, thin: small ? .9 : 1.1 };
  g.save(); g.translate(dx, 0); const come = p.copy || !passes.indexOf(p) ? 1 : clamp((s - p.in - .06) / .16);
  if (copied) { // the thread is wound in: it slides to the reel and turns into the copied voice's colour there
    const pull = soft(copied) * (W - p.home); silk(p.home, W - pull, q => high(q + pull) * clamp((q - p.home) / 60), { ...look, name, spin: spin + pull / look.loop * 2 * Math.PI * -1 });
    silk(0, p.home, q => high(q) * (1 - clamp(copied * 3)), { ...look, name, alpha: a * (1 - clamp(copied * 3)) }); reel(t.who, p.home, soft(copied) * ROUNDS, big, 0, 1);
  } else silk(-look.loop / 2, end, q => high(q) * clamp((end - q) / 40), { ...look, name });
  if (real) { if (x < W && !copied) { g.fillStyle = css(colour, .16); g.beginPath(); g.arc(x, Y, 13, 0, 7); g.fill(); g.fillStyle = css(colour); g.beginPath(); g.arc(x, Y, 5, 0, 7); g.fill(); } } // the head of a voice not yet copied is only a point
  else reel(t.who, x, ROUNDS * (1 - .5 * clamp((x - p.home) / (W - p.home))), big * (1 + .08 * loud(s, s + .05)), calm ? 0 : (x - p.home) / big, a * come); // the copied voice rolls along the line and unwinds over the words
  g.restore();
  const read = along(p.path, s - (real ? .14 : 0), 0, 1), [ghost, solid] = p.el.children; // a person's words follow the voice; a copy's words wait for it
  p.el.style.visibility = "visible"; p.el.style.opacity = clamp(1 - gone * 1.9); p.el.style.transform = `translateX(${dx.toFixed(1)}px)`;
  solid.style.clipPath = `inset(-60% ${(p.wide - read + p.left).toFixed(1)}px -60% -40px)`; ghost.style.clipPath = `inset(-60% -40px -60% ${(read - p.left).toFixed(1)}px)`; if (!real) ghost.style.opacity = clamp((s - p.in - (p.copy ? 0 : .12)) / (p.first ? .25 : .1));
  if (t.copied && p.last) [...solid.children].forEach((w, n) => { const f = clamp(copied * 2.2 - (n * 5 % 7) * .12); w.style.transform = calm ? "" : `translateY(${(f * f * p.size * 1.1).toFixed(1)}px)`; w.style.opacity = 1 - f; });
}
const stretch = k => q => mix(chart[Math.floor(q / STEP)] || 0, chart[Math.floor(q / STEP) + 1] || 0, q / STEP % 1) * tall * k; // the whole conversation, along the screen
function drawAll(k) { // the whole conversation on one line, k seconds after it ended: first in ink, then who was who
  g.clearRect(0, 0, W, H); g.fillStyle = css(TONE.pale); g.fillRect(0, Y - .75, W, 1.5);
  const seen = soft(clamp(k / 1.1)) * W, told = soft(clamp((k - 1.3) / 1.1)) * W, small = W < 760, high = stretch(small ? .62 : .8);
  T.turns.forEach((t, n) => {
    const a = t.from / T.seconds * W, b = Math.min(seen, (t.to + .1) / T.seconds * W), m = clamp(told, a, b), look = { loop: small ? 26 : 52, strands: small ? 5 : 9, thin: small ? .8 : 1, alpha: hover >= 0 && hover !== n ? .22 : 1 };
    if (m > a) silk(a, m, high, { ...look, name: t.real ? "gold" : t.who, alpha: look.alpha * (t.real || hover === n ? 1 : .62), thin: look.thin * (t.real ? 1.35 : 1) }); if (b > m) silk(m, b, high, { ...look, name: "ink" });
  });
}
function waiting(k) { // before it is played: the conversation, still silent
  g.clearRect(0, 0, W, H); g.fillStyle = css(TONE.pale); g.fillRect(0, Y - .75, W, 1.5); const high = stretch(.6 * k);
  silk(0, W, q => high(q) * clamp((Math.abs(q - W / 2) - 60) / 50), { loop: W < 760 ? 40 : 80, strands: 9, name: "pale", thin: 1 });
}
function words(id, text, colour) { const e = $(id); if (e.dataset.now !== text) { e.dataset.now = text; e.innerHTML = text; if (!calm) e.animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 350, easing: "ease-out" }); } e.style.setProperty("--me", colour); }
function reach(s) { // the picture at second s
  if (until && s >= until) return stop();
  if (!passes.length) lay(); // played before the letters had loaded; hung again when they have
  held = s; g.clearRect(0, 0, W, H); g.fillStyle = css(TONE.pale); g.fillRect(0, Y - .75, W, 1.5);
  let n = passes.length - 1; while (n && passes[n].in > s) n--;
  const p = passes[n], was = passes[n - 1], t = T.turns[p.turn], copying = t.copied && s > t.to + .05, gone = was && !p.copy ? (s - p.in) / (p.first ? .42 : .26) : 1;
  passes.forEach((q, k) => { if (k !== n && !(k === n - 1 && gone < 1)) q.el.style.visibility = "hidden"; });
  if (gone < 1) drawPass(was, s, gone);
  drawPass(p, s);
  let say = p.turn; while (say && !T.turns[say].note) say--;
  words("told", copying ? t.copied : T.turns[say].note, t.note && t.who && (known(t) || p.turn < 4) ? css(copying ? TONE[t.who] : known(t) ? [150, 100, 0] : tone(t)) : "var(--ink)"); words("gloss", copying ? "" : t.means);
  $("catch").hidden = until > 0 || caught >= 0 || p.turn < 4 || p.turn > T.turns.length - 2;
}
function finish(k) { // the end
  over = performance.now() - k * 1000; stage.classList.add("over"); stage.classList.remove("live"); $("catch").hidden = true; $("passes").childNodes.forEach(e => e.style.visibility = "hidden");
  const at = T.turns.findIndex(t => t.hidden), line = `“${T.turns[at].means}”`;
  words("told", `Gold was recorded. Our model spoke the rest.<small>${caught < 0 ? `The hidden one was ${line}` : caught === at ? "You found the hidden one." : `Not that one. The hidden one was ${line}`}</small>`, "var(--ink)"); words("gloss", "Tap any part of the line to hear it again."); drawAll(k); wake();
}
function rest(was) { // paused, or a single line is over
  if (until) { until = 0; finish(9); } else resume = was && !was.ended && was.currentTime < was.duration - .3 ? was.currentTime : 0;
}
function tell() { if (!stage.classList.contains("over")) finish(calm ? 9 : 0); }
if (T) {
  $("hear").hidden = false; let tried = false;
  const go = (from, to = 0) => {
    if (from && !ready[T.src] && !tried) { tried = true; return whole(T).then(() => go(from, to)); } // jumping needs the whole clip: the host sends no parts
    start(T, stage, from); until = to; over = 0; hover = -1; stage.classList.remove("over"); stage.classList.add("live");
  };
  const one = n => go(T.turns[n].from, T.turns[n].to + .25);
  $("turns").innerHTML = T.turns.map((t, n) => `<li><button data-turn="${n}"><b>${t.who}<small>${t.real ? "recorded" : "our model"}</small></b><span lang="hi">${t.say}</span><span>${t.means}</span></button></li>`).join("");
  $("turns").onclick = e => { const b = e.target.closest("button"); if (b) { stage.scrollIntoView({ block: "end", behavior: calm ? "auto" : "smooth" }); one(+b.dataset.turn); } };
  $("call").onclick = () => { if (take) return stop(); if (!resume) caught = -1; go(resume); };
  $("catch").onclick = () => { let n = passes.findLastIndex(p => p.in <= held); n = passes[n].turn; caught = held - T.turns[n].from < .7 && n > 4 ? n - 1 : n; $("catch").hidden = true; }; // a late tap means the line before
  const under = e => { const s = (e.clientX - cv.getBoundingClientRect().left) / W * T.seconds; return T.turns.findIndex(t => s < t.to + .2); };
  cv.onclick = e => { if (over) { const n = under(e); if (n >= 0) one(n); } else if (stage.classList.contains("live")) $("call").click(); };
  cv.onpointermove = e => { if (!over || e.pointerType === "touch") return; const n = under(e); if (n !== hover) { hover = n; $("gloss").textContent = $("gloss").dataset.now = T.turns[n]?.means || ""; drawAll(9); } };
  cv.onpointerleave = () => { if (over && hover >= 0) { hover = -1; words("gloss", "Tap any part of the line to hear it again."); drawAll(9); } };
  const idle = () => { lay(); if (over) drawAll(9); else if (stage.classList.contains("live")) reach(held); else waiting(1); };
  document.fonts.load('500 60px "Anek Devanagari"', T.turns.map(t => t.say).join("")).finally(() => new ResizeObserver(idle).observe(stage));
  new IntersectionObserver(([e], seen) => { if (e.isIntersecting) { seen.disconnect(); whole(T); fetch(T.drawn).then(r => r.text()).then(t => { [peaks, levels] = t.split("\n"); string(); if (!take && !over && !resume) waiting(1); }).catch(() => {}); } }, { rootMargin: "100px" }).observe(stage); // fetched only for visitors who reach it
}
const heard = beads.map(() => 0); // how strongly each bead is sounding, eased so it never jumps
let tap = null; // a touched bead sends one ripple along the garland
let running = false; const wake = () => { if (!running) { running = true; requestAnimationFrame(follow); } }; // one loop at a time
function follow() { // the time, and the voice travelling out along the garland from the language that is speaking
  const env = audio && sounding.env || [0], at = audio ? audio.currentTime * 25 : 0, from = beads.findIndex(b => b.value === (audio ? sounding.language : language)); // -1 for a language with no bead
  if (take) reach(audio.currentTime);
  else { $("at").textContent = clock(at / 25); $("bar").style.transform = `scaleX(${Math.min(1, at / env.length)})`; }
  const since = tap ? performance.now() - tap.at : 0; if (since > 1500) tap = null;
  let moving = !!audio || !!tap;
  if (over && performance.now() - over < 3000) { drawAll((performance.now() - over) / 1000); moving = true; }
  if (!calm) beads.forEach((b, i) => {
    const voice = audio && from >= 0 ? Math.min(1, (env[Math.floor(at - Math.abs(i - from) * 1.2)] || 0) * 1.15) ** 1.5 : 0; // peaks stand out, so syllables read as beats
    const want = Math.max(voice, tap ? .9 * Math.exp(-((since / 50 - Math.abs(i - tap.from)) ** 2) / 2.5) * (1 - since / 1500) : 0);
    heard[i] += (want - heard[i]) * (want > heard[i] ? .45 : .14); if (heard[i] < .004) heard[i] = 0; else moving = true;
    b.parentNode.style.setProperty("--v", heard[i].toFixed(3));
  });
  button.style.setProperty("--v", (take ? 0 : heard[from] || 0).toFixed(3));
  if (moving) requestAnimationFrame(follow); else running = false;
}
}

if ($("chars")) {
const lakh = n => n >= 1e7 ? num(n / 1e7) + " crore" : n >= 1e5 ? num(n / 1e5) + " lakh" : num(n);
const slider = $("chars"), size = v => { const n = 10 ** (4 + v / 100 * 3.3), unit = 10 ** Math.floor(Math.log10(n)) / 2; return Math.round(n / unit) * unit; };
function count(chars, plan = cheapest(chars)) {
  const b = bill(plan, chars), best = cheapest(chars);
  $("need").textContent = lakh(chars);
  slider.setAttribute("aria-valuetext", lakh(chars) + " characters");
  $("advice").textContent = `${best.name} costs least for this much, about ${chars < 81000 ? Math.round(chars / 900) + " minutes" : num(Math.round(chars / 54000)) + " hours"} of speech. ${plan.name}: ${rs(b.total)} each month with GST.`;
  $("paper").innerHTML = [[`${plan.name} plan`, rs(plan.price)], [`Extra characters${b.extra ? `, ${lakh(chars - plan.chars)}` : ""}`, rs(b.extra)], ["GST at 18%", rs(b.gst)]].map(([a, v]) => `<dt>${a}</dt><dd>${v}</dd>`).join("") + `<dt class="sum">Each month</dt><dd class="sum">${rs(b.total)}</dd>`;
}
slider.oninput = () => count(size(+slider.value));
for (const p of PLANS) $("see-" + p.id).onclick = () => { slider.value = Math.log10(p.chars / 1e4) / 3.3 * 100; count(p.chars, p); $("paper").scrollIntoView({ block: "center" }); };
slider.oninput();
}

if ($("copy")) $("copy").onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($("code").textContent); b.textContent = "Copied"; } catch { b.textContent = "Select the code and copy it"; } setTimeout(() => b.textContent = "Copy code", 2000); };
}
