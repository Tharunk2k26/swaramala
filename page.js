// Everything that is not the 3D journey: playing clips (home), working out bills (prices), copying code (models).
{
const $ = id => document.getElementById(id);
const num = n => n.toLocaleString("en-IN"), rs = n => "₹" + num(n);

let now = null; // the clip being played
function stop() {
  if (!now) return;
  now.audio.pause(); now.button.textContent = now.label; now = null;
}
function play(clip, button, note) {
  const same = now && now.button === button;
  stop();
  if (same) return;
  const audio = new Audio(clip.src), mine = now = { audio, clip, button, label: button.dataset.label ||= button.textContent };
  button.textContent = "Stop";
  $("note").textContent = note;
  audio.onended = () => now === mine && stop();
  const failed = () => { if (now === mine) { stop(); button.textContent = "Try again"; } };
  audio.onerror = failed;
  audio.play().catch(failed);
}
self.voiceLevel = () => now ? now.clip.env[Math.floor(now.audio.currentTime * 25)] || 0 : 0; // journey.js moves the peacock's tail with this

if ($("play")) {
// One sentence, and you change who says it. Choosing a model changes the languages, and choosing a language changes the voices.
const chosen = name => document.querySelector(`[name=${name}]:checked`)?.value;
const model = () => CLIPS.models.find(m => m.name === chosen("model"));
const clip = () => model().clips.find(c => c.language === chosen("language") && c.voice === chosen("voice"));
function offer(name, items) { // keeps the earlier choice where it still exists
  const box = $("pick-" + name), before = chosen(name), at = Math.max(0, items.findIndex(x => x.value === before));
  box.hidden = items.length < 2; // nothing to choose
  box.querySelectorAll("label").forEach(l => l.remove());
  box.insertAdjacentHTML("beforeend", items.map((x, i) => `<label><input type="radio" name="${name}" value="${x.value}" ${i === at ? "checked" : ""}><span>${x.value}</span>${x.own ? `<span lang="${x.lang}">${x.own}</span>` : ""}</label>`).join(""));
}
const languages = () => offer("language", [...new Set(model().clips.map(c => c.language))].map(l => ({ value: l, ...CLIPS.languages[l] })));
const voices = () => offer("voice", model().clips.filter(c => c.language === chosen("language")).map(c => ({ value: c.voice })));
function show() {
  const c = clip(), l = CLIPS.languages[c.language];
  $("say").textContent = l.say; $("say").lang = l.lang; $("means").textContent = l.means || "";
  $("plan").textContent = model().plan;
  $("wave").innerHTML = "<i></i>".repeat(60);
  [...$("wave").children].forEach((bar, i) => bar.style.height = 100 * c.env[Math.floor(i / 60 * c.env.length)] + "%");
}
function change(refill) {
  const playing = now?.button === $("play");
  stop(); refill(); show();
  if (playing) $("play").click(); // carry on in the new voice
}
$("pick-model").onchange = () => change(() => { languages(); voices(); });
$("pick-language").onchange = () => change(voices);
$("pick-voice").onchange = () => change(() => {});
$("play").onclick = e => { play(clip(), e.currentTarget, ""); follow(); };
function follow() {
  const mine = now, at = mine?.button === $("play") ? mine.audio.currentTime / mine.audio.duration || 0 : 0;
  [...$("wave").children].forEach((bar, i) => bar.classList.toggle("on", i < at * 60));
  if (at || mine?.button === $("play")) requestAnimationFrame(follow);
}
// every language gets a colour; the ones you can hear lead to the player
const COLOURS = ["#c23a0b", "#b5134f", "#5b2a86", "#0b5fa5", "#006b5e", "#0b7a3b", "#a3480a"];
document.querySelectorAll(".langs div").forEach((tile, i) => {
  const own = tile.querySelector("strong"), name = tile.lastChild.textContent.trim(), has = CLIPS.models.find(m => m.clips.some(c => c.language === name));
  tile.style.setProperty("--c", COLOURS[(i * 3) % 7]);
  const open = e => { if (!has) return; stop(); for (const [k, v] of [["model", has.name], ["language", name]]) { document.querySelector(`[name=${k}][value="${v}"]`).checked = true; k === "model" ? languages() : voices(); } show(); };
  if (has) { tile.insertAdjacentHTML("beforeend", `<a href="#listen">Hear it</a>`); tile.lastChild.onclick = open; }
  const chip = Object.assign(document.createElement("a"), { href: has ? "#listen" : "#languages", textContent: own.textContent, lang: own.lang, title: name, onclick: open });
  chip.setAttribute("aria-label", name); chip.style.setProperty("--c", COLOURS[(i * 3) % 7]); $("chips").append(chip);
});
const HELLO = [["hi", "नमस्ते"], ["ta", "வணக்கம்"], ["te", "నమస్కారం"], ["bn", "নমস্কার"], ["kn", "ನಮಸ್ಕಾರ"], ["ml", "നമസ്കാരം"], ["gu", "નમસ્તે"], ["pa", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ"], ["or", "ନମସ୍କାର"], ["ur", "آداب"]];
let turn = 0;
if (!matchMedia("(prefers-reduced-motion:reduce)").matches) setInterval(() => { const [l, w] = HELLO[++turn % HELLO.length]; $("greeting").lang = l; $("greeting").textContent = w; }, 1800);
offer("model", CLIPS.models.map(m => ({ value: m.name, own: m.hi, lang: "hi" }))); languages(); voices(); show();
const first = CLIPS.models[0].clips[0];
$("hello").onclick = e => play(first, e.currentTarget, `“${CLIPS.languages[first.language].say}”`);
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
