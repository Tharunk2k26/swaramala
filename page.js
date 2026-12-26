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
const clock = s => "0:" + String(Math.round(s)).padStart(2, "0");
const sound = c => new Audio().canPlayType('audio/mp4; codecs="mp4a.40.2"') ? c.src : c.wav; // the small file where it can be played
const ready = {}; // each clip fetched whole in advance: Safari won't stream from a host that ignores range requests, and play starts at once
for (const c of CLIPS.models.flatMap(m => m.clips)) fetch(sound(c)).then(r => r.ok && r.blob()).then(b => { if (b) ready[c.src] = URL.createObjectURL(b); }).catch(() => {});
function stop() { const was = audio; audio = null; was?.pause(); button.classList.remove("on"); button.setAttribute("aria-label", "Play"); }
function start() {
  const mine = audio = new Audio(ready[clip().src] || sound(clip())), failed = () => { if (audio === mine) { stop(); $("note").textContent = "The clip didn’t load. Press play to try again."; } };
  button.classList.add("on"); button.setAttribute("aria-label", "Stop"); $("note").textContent = "";
  mine.onended = mine.onpause = () => audio === mine && stop(); mine.onerror = failed; // a phone call or unplugged headphones pause it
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
function change(refill) { const playing = audio; stop(); refill(); show(); if (playing && clip()) start(); } // carry on in the new voice
$("pick-model").onchange = () => change(voices);
$("pick-voice").onchange = () => change(() => {});
$("mala").onclick = e => { const b = e.target.closest("button"); if (b) { change(() => { language = b.value; models(); voices(); }); tap = { from: beads.indexOf(b), at: performance.now() }; wake(); } };
button.onclick = () => audio ? stop() : start();
beads.forEach(b => { if (CLIPS.languages[b.value]) b.dataset.when = "now"; });
models(); voices(); show();
new IntersectionObserver(([e]) => $("mala").classList.toggle("away", !e.isIntersecting)).observe($("mala")); // the wave rests when out of sight
for (const name of document.querySelectorAll(".wall a")) name.onclick = () => beads.find(b => b.value === name.dataset.lang).click(); // a name in the list finds its bead
const heard = beads.map(() => 0); // how strongly each bead is sounding, eased so it never jumps
let tap = null; // a touched bead sends one ripple along the garland
let running = false; const wake = () => { if (!running) { running = true; requestAnimationFrame(follow); } }; // one loop at a time
function follow() { // the time, and the voice travelling out along the garland from the language that is speaking
  const env = audio ? clip().env : [0], at = audio ? audio.currentTime * 25 : 0, from = beads.findIndex(b => b.value === language);
  $("at").textContent = clock(at / 25); $("bar").style.transform = `scaleX(${Math.min(1, at / env.length)})`;
  const since = tap ? performance.now() - tap.at : 0; if (since > 1500) tap = null;
  let moving = !!audio || !!tap;
  if (!calm) beads.forEach((b, i) => {
    const voice = audio ? Math.min(1, (env[Math.floor(at - Math.abs(i - from) * 1.2)] || 0) * 1.15) ** 1.5 : 0; // peaks stand out, so syllables read as beats
    const want = Math.max(voice, tap ? .9 * Math.exp(-((since / 50 - Math.abs(i - tap.from)) ** 2) / 2.5) * (1 - since / 1500) : 0);
    heard[i] += (want - heard[i]) * (want > heard[i] ? .45 : .14); if (heard[i] < .004) heard[i] = 0; else moving = true;
    b.parentNode.style.setProperty("--v", heard[i].toFixed(3));
  });
  button.style.setProperty("--v", heard[from].toFixed(3));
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
