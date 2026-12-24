// Everything on the page that is not the 3D journey: playing clips, languages, prices.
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

const when = $("when"), latest = CLIPS.steps.length - 1;
$("pick").insertAdjacentHTML("beforeend", CLIPS.asked.map((s, i) => `<label><input type="radio" name="ask" id="ask${i}" value="${i}" ${i ? "" : "checked"}><span lang="hi">${s}</span></label>`).join(""));
when.max = when.value = latest;
$("first").textContent = "Step " + num(CLIPS.steps[0]);
const chosen = () => CLIPS.clips[+document.querySelector("[name=ask]:checked").value][when.value];
function show() {
  stop();
  $("play").textContent = "Play";
  $("heard").textContent = chosen().heard;
  $("last").textContent = "Step " + num(CLIPS.steps[when.value]) + " of 30,000";
  when.setAttribute("aria-valuetext", "Step " + num(CLIPS.steps[when.value]));
}
when.oninput = show;
$("pick").onchange = show;
$("play").onclick = e => play(chosen(), e.currentTarget, "");
$("hello").onclick = e => play(CLIPS.clips[0][latest], e.currentTarget, `Step ${num(CLIPS.steps[latest])} of training: “${CLIPS.asked[0]}”`);
show();

$("langs").innerHTML = [["Hindi", "हिन्दी", "hi"], ["Tamil", "தமிழ்", "ta"], ["Telugu", "తెలుగు", "te"], ["Bengali", "বাংলা", "bn"], ["Marathi", "मराठी", "mr"], ["Kannada", "ಕನ್ನಡ", "kn"], ["Assamese", "অসমীয়া", "as"], ["Bodo", "बड़ो", "brx"], ["Dogri", "डोगरी", "doi"], ["Gujarati", "ગુજરાતી", "gu"], ["Kashmiri", "کٲشُر", "ks"], ["Konkani", "कोंकणी", "kok"], ["Maithili", "मैथिली", "mai"], ["Malayalam", "മലയാളം", "ml"], ["Manipuri", "ꯃꯤꯇꯩꯂꯣꯟ", "mni"], ["Nepali", "नेपाली", "ne"], ["Odia", "ଓଡ଼ିଆ", "or"], ["Punjabi", "ਪੰਜਾਬੀ", "pa"], ["Sanskrit", "संस्कृतम्", "sa"], ["Santali", "ᱥᱟᱱᱛᱟᱲᱤ", "sat"], ["Sindhi", "سنڌي", "sd"], ["Urdu", "اردو", "ur"]]
  .map(([en, own, id]) => `<div><strong lang="${id}" ${/^(ks|sd|ur)$/.test(id) ? 'dir="rtl"' : ""}>${own}</strong>${en}</div>`).join("");

const lakh = n => n >= 1e7 ? num(n / 1e7) + " crore" : n >= 1e5 ? num(n / 1e5) + " lakh" : num(n);
$("plans").innerHTML = PLANS.map(p => `<article><h3><span lang="hi">${p.hi}</span>${p.name}</h3><p>${p.for}</p><p class="rs">${rs(p.price)}<small>a month</small></p><p><strong>${lakh(p.chars)}</strong> characters${p.extra ? `, then ₹${p.extra} per 10,000` : ", no extra use"}</p><p>${p.voices ? `<strong>${p.voices}</strong> copied voice${p.voices > 1 ? "s" : ""}` : "Our own voices only"}</p><button class="btn" id="see-${p.id}" aria-label="See monthly cost for ${p.name}">See monthly cost</button></article>`).join("");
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
