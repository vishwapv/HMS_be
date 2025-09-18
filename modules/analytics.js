// modules/analytics.js
const Patient = require("../models/Patient");
const Visit = require("../models/Visit");
const Payment = require("../models/Payment");
const Doctor = require("../models/Doctor");

/* ---------- date helpers ---------- */
function startOfDay(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function endOfDay(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
function startOfMonth(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function startOfYear(d = new Date()) { return new Date(d.getFullYear(), 0, 1); }
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d; }

function rangeFromPeriod(period) {
  const now = new Date();
  const to = endOfDay(now);
  switch (period) {
    case "day": return { from: startOfDay(now), to };
    case "week": return { from: daysAgo(7), to };
    case "month": return { from: startOfMonth(now), to };
    case "year": return { from: startOfYear(now), to };
    case "overall":
    default: return { from: new Date(0), to: null }; // no upper bound
  }
}

async function sumPayments(from, to) {
  const match = to ? { createdAt: { $gte: from, $lt: to } } : { createdAt: { $gte: from } };
  const a = await Payment.aggregate([
    { $match: match },
    { $group: { _id: null, amount: { $sum: "$amount" } } },
  ]);
  return a[0]?.amount || 0;
}

/* ---------- existing receptionSummary unchanged (not shown) ---------- */
/* Add/keep your existing exports.receptionSummary here */

/* ---------- adminSummary with period + reception details ---------- */
exports.adminSummary = (period = "month") =>
  new Promise(async (resolve, reject) => {
    try {
      const { from, to } = rangeFromPeriod(period);

      // --- Revenue totals + by department (from Payment) ---
      const matchPay = to ? { createdAt: { $gte: from, $lt: to } } : { createdAt: { $gte: from } };
      const [totalRevenue, byDeptAgg] = await Promise.all([
        sumPayments(from, to),
        Payment.aggregate([
          { $match: matchPay },
          {
            $project: {
              dept: {
                $cond: [
                  { $ifNull: ["$dept", false] }, "$dept",
                  { $cond: [{ $ifNull: ["$visitType", false] }, "$visitType", "Other"] }
                ],
              },
              amount: 1,
            },
          },
          { $group: { _id: "$dept", amount: { $sum: "$amount" } } },
          { $project: { key: "$_id", amount: 1, _id: 0 } },
          { $sort: { amount: -1 } },
        ]),
      ]);

      // --- Costs/Investments (stub to 0; swap with real collections when ready) ---
      const costs = { salaries: 0, consumables: 0, maintenance: 0, utilities: 0, misc: 0 };
      costs.total = costs.salaries + costs.consumables + costs.maintenance + costs.utilities + costs.misc;
      const investments = 0;
      const profit = totalRevenue - costs.total - investments;

      // --- Reception slice (in same period) ---
      // New patient registrations in range
      const matchPatients = to ? { createdAt: { $gte: from, $lt: to } } : { createdAt: { $gte: from } };
      const totalPatients = await Patient.countDocuments(matchPatients);

      // OPD/IPD counts (from Visit)
      const matchVisits = to ? { createdAt: { $gte: from, $lt: to } } : { createdAt: { $gte: from } };
      const opdIpd = await Visit.aggregate([
        { $match: matchVisits },
        { $group: { _id: "$visitType", count: { $sum: 1 } } },
      ]);
      const opd = opdIpd.find((x) => x._id === "OPD")?.count || 0;
      const ipd = opdIpd.find((x) => x._id === "IPD")?.count || 0;

      // Amount by method (CASH/UPI/CARD)
      const byMethod = await Payment.aggregate([
        { $match: matchPay },
        { $group: { _id: "$method", amount: { $sum: "$amount" } } },
        { $project: { key: "$_id", amount: 1, _id: 0 } },
        { $sort: { amount: -1 } },
      ]);

      // Top doctors by number of visits in range
      const topDocsAgg = await Visit.aggregate([
        { $match: matchVisits },
        { $group: { _id: "$doctorId", patients: { $sum: 1 }, name: { $last: "$doctorName" } } },
        { $sort: { patients: -1 } },
        { $limit: 5 },
      ]);
      const topDoctors = await Promise.all(
        topDocsAgg.map(async (r) => {
          let name = r.name;
          if (!name && r._id) {
            const d = await Doctor.findById(r._id).lean();
            name = d?.name || "Unknown";
          }
          return { doctorId: r._id ? String(r._id) : "N/A", name, patients: r.patients };
        })
      );

      return resolve({
        period,
        range: { from: from.toISOString(), to: to ? to.toISOString() : null },
        revenue: {
          total: totalRevenue,
          byDept: byDeptAgg,
        },
        costs,
        investments,
        profit,
        reception: {
          patients: { total: totalPatients, opd, ipd },
          amount: { total: totalRevenue, byMethod },
          topDoctors,
        },
      });
    } catch (e) { return reject(e); }
  });
