// node test_plans.js
const assert = require("assert"), { PLANS, bill, cheapest } = require("./plans.js");
const [free, pro, max, ultra] = PLANS;
assert.deepEqual(bill(pro, 300000), { extra: 0, gst: 90, total: 589 });
assert.deepEqual(bill(pro, 300001), { extra: 20, gst: 93, total: 612 });
assert.equal(bill(free, 10001), null);
for (const p of PLANS) assert.equal(cheapest(p.chars), p, p.name + " should be the cheapest at its own limit");
assert.equal(cheapest(10001), pro);
// prices.html shows the prices as plain text for search engines, so it has to agree with plans.js
const html = require("fs").readFileSync(__dirname + "/prices.html", "utf8"), lakh = { free: "10,000", pro: "3 lakh", max: "15 lakh", ultra: "1 crore" };
for (const p of PLANS) {
  const card = html.split("<article>").find(a => a.includes(`id="see-${p.id}"`));
  for (const s of [p.name + "<", "₹" + p.price.toLocaleString("en-IN") + "<", `<strong>${lakh[p.id]}</strong>`, p.extra ? `₹${p.extra} per` : "then it stops until next month", p.voices ? `<strong>${p.voices}</strong> copied voice` : "ready-made voices only"]) assert(card.includes(s), p.name + " card in prices.html is missing " + s);
}
// the home page repeats the plans in one line each
const home = require("fs").readFileSync(__dirname + "/index.html", "utf8");
for (const p of PLANS) assert(home.includes(`<h3>${p.name}</h3><p class="rs">₹${p.price.toLocaleString("en-IN")}<small>a month</small></p><p>${lakh[p.id]} characters` + (p.voices ? `, ${p.voices} copied voices` : "</p>")), p.name + " on the home page disagrees with plans.js");
console.log("ok");
