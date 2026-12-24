// Everything on the page that is not the 3D journey: playing clips and working out bills.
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

$("pick").insertAdjacentHTML("beforeend", CLIPS.map((c, i) => `<label><input type="radio" name="ask" id="ask${i}" value="${i}" ${i ? "" : "checked"}><span lang="hi">${c.asked}</span></label>`).join(""));
const chosen = () => CLIPS[document.querySelector("[name=ask]:checked").value];
$("pick").onchange = () => { stop(); $("play").textContent = "Play"; };
$("play").onclick = e => play(chosen(), e.currentTarget, "");
$("hello").onclick = e => play(CLIPS[0], e.currentTarget, `“${CLIPS[0].asked}”`);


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

$("copy").onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($("code").textContent); b.textContent = "Copied"; } catch { b.textContent = "Select the code and copy it"; } setTimeout(() => b.textContent = "Copy code", 2000); };
}
