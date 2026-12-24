// node test_plans.js
const assert = require("assert"), { PLANS, bill, cheapest } = require("./plans.js");
const [angan, dukaan, bazaar, mela] = PLANS;
assert.deepEqual(bill(dukaan, 300000), { extra: 0, gst: 90, total: 589 });
assert.deepEqual(bill(dukaan, 300001), { extra: 20, gst: 93, total: 612 });
assert.equal(bill(angan, 10001), null);
for (const p of PLANS) assert.equal(cheapest(p.chars), p, p.name + " should be the cheapest at its own limit");
assert.equal(cheapest(10001), dukaan);
// prices.html shows the prices as plain text for search engines, so it has to agree with plans.js
const html = require("fs").readFileSync(__dirname + "/prices.html", "utf8"), lakh = { angan: "10,000", dukaan: "3 lakh", bazaar: "15 lakh", mela: "1 crore" };
for (const p of PLANS) {
  const card = html.split("<article>").find(a => a.includes(`id="see-${p.id}"`));
  for (const s of [p.name, p.hi, "₹" + p.price.toLocaleString("en-IN") + "<", `<strong>${lakh[p.id]}</strong>`, p.extra ? `₹${p.extra} per` : "no extra use"]) assert(card.includes(s), p.name + " card in prices.html is missing " + s);
}
console.log("ok");
