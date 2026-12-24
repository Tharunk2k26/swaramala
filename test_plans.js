// node test_plans.js
const assert = require("assert"), { PLANS, bill, cheapest } = require("./plans.js");
const [angan, dukaan, bazaar, mela] = PLANS;
assert.deepEqual(bill(dukaan, 300000), { extra: 0, gst: 90, total: 589 });
assert.deepEqual(bill(dukaan, 300001), { extra: 20, gst: 93, total: 612 });
assert.equal(bill(angan, 10001), null);
for (const p of PLANS) assert.equal(cheapest(p.chars), p, p.name + " should be the cheapest at its own limit");
assert.equal(cheapest(10001), dukaan);
console.log("ok");
