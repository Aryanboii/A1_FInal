/* Plot data helpers for the Shri Ram Enclave plot explorer.
   Geometry + area come from shri-ram-enclave-plots-v1.json; availability / price / facing overrides come from
   shri-ram-enclave-inventory.json (public file: only put information there that you are happy to show to every visitor). */
export const STATUS = {
  available: { label: "Available", color: "#2e9e5b" },
  booked: { label: "Booked", color: "#f28c28" },
  sold: { label: "Sold", color: "#d64545" },
  hold: { label: "On Hold", color: "#e6c229" },
  reserved: { label: "Reserved", color: "#3b82f6" },
  unverified: { label: "Status not updated", color: "#a3a8ad" }
};
const OK_STATUS = new Set(Object.keys(STATUS));
const base = "/assets/data/";

export async function loadPlotData() {
  const r = await fetch(base + "shri-ram-enclave-plots-v1.json");
  if (!r.ok) throw new Error("plot data " + r.status);
  const data = await r.json();
  let inv = null;
  try { const ri = await fetch(base + "shri-ram-enclave-inventory.json"); if (ri.ok) inv = await ri.json(); } catch (e) { /* inventory is optional */ }
  applyInventory(data, inv);
  return data;
}

export function applyInventory(data, inv) {
  data.inventoryUpdated = (inv && inv.updated) || null;
  const o = (inv && inv.plots) || {};
  for (const p of data.plots) {
    const v = o[p.plotNumber]; if (!v || typeof v !== "object") continue;
    if (OK_STATUS.has(v.status)) p.status = v.status;
    if (Number.isFinite(v.pricePerSqYd) && v.pricePerSqYd > 0) { p.pricePerSqYd = v.pricePerSqYd; p.priceBasis = v.priceBasis || "inventory"; }
    if (typeof v.facing === "string" && v.facing.trim()) p.facing = v.facing.trim().slice(0, 40);
    if (typeof v.dimensions === "string" && v.dimensions.trim()) p.dimensions = { label: v.dimensions.trim().slice(0, 40) };
    if (Number.isFinite(v.plcPct) && v.plcPct >= 0) p.plcPct = v.plcPct;
  }
}

export const fmtINR = n => "₹" + Math.round(n).toLocaleString("en-IN");
export const fmtLakh = n => { const l = n / 1e5; return l >= 100 ? "₹" + (l / 100).toFixed(2).replace(/\.?0+$/, "") + " Cr" : "₹" + l.toFixed(l < 10 ? 2 : 1).replace(/\.?0+$/, "") + " L"; };
export const estPrice = p => (p.pricePerSqYd ? Math.round(p.areaSqYd * p.pricePerSqYd) : null);
export const fmtArea = a => (Math.round(a * 100) / 100).toString();
export const roadText = p => {
  const w = p.roadWidthsFt || [];
  if (!w.length) return null;
  return w.length === 1 ? w[0] + " ft" : w.join(" ft & ") + " ft (corner plot)";
};

/* Search tokens: "42", "2a, 12", "100-150" is not special; each token matches plot numbers that start with it. */
export function matchPlot(p, f) {
  if (f.q) {
    const toks = f.q.toLowerCase().split(/[\s,]+/).filter(Boolean);
    const n = p.plotNumber.toLowerCase();
    if (!toks.some(t => n === t || n.startsWith(t))) return false;
  }
  if (f.min !== "" && p.areaSqYd < +f.min) return false;
  if (f.max !== "" && p.areaSqYd > +f.max) return false;
  if (f.budget !== "") { const e = estPrice(p); if (e == null || e > +f.budget * 1e5) return false; }
  if (f.road !== "") { if (!(p.roadWidthsFt || []).includes(+f.road)) return false; }
  if (f.status !== "") { if ((p.status || "unverified") !== f.status) return false; }
  return true;
}
export const isActive = f => Object.values(f).some(v => v !== "");
export const sortPlots = (a, b) => parseInt(a.plotNumber) - parseInt(b.plotNumber) || a.plotNumber.localeCompare(b.plotNumber);
