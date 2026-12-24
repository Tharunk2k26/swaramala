// Prices in rupees before GST. Characters are per month; `extra` is the price of each further 10,000.
const PLANS = [
  { id: "free", name: "Free", for: "Trying it out", price: 0, chars: 10000, extra: null, voices: 0 },
  { id: "pro", name: "Pro", for: "Creators and small shops", price: 499, chars: 300000, extra: 20, voices: 1 },
  { id: "max", name: "Max", for: "Apps and growing teams", price: 1999, chars: 1500000, extra: 16, voices: 10 },
  { id: "ultra", name: "Ultra", for: "Call centres and publishers", price: 9999, chars: 10000000, extra: 12, voices: 50 },
];
const GST = 0.18;

function bill(plan, chars) {
  const over = Math.max(0, chars - plan.chars);
  if (over && plan.extra === null) return null; // the free plan stops at its limit
  const extra = Math.ceil(over / 10000) * (plan.extra || 0);
  const gst = Math.round((plan.price + extra) * GST);
  return { extra, gst, total: plan.price + extra + gst };
}

function cheapest(chars) {
  return PLANS.filter(p => bill(p, chars)).sort((a, b) => bill(a, chars).total - bill(b, chars).total)[0];
}

if (typeof module !== "undefined") module.exports = { PLANS, bill, cheapest };
