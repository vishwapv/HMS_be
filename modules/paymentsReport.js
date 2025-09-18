// modules/paymentsReport.js
const Payment = require("../models/Payment");

function buildMatch(q) {
  const match = {};
  if (q.visitType && q.visitType !== "ALL") match.visitType = q.visitType;
  if (q.method && q.method !== "ALL") match.method = q.method;
  if (q.doctorId) match.doctorId = q.doctorId;
  if (q.from || q.to) {
    match.createdAt = {};
    if (q.from) match.createdAt.$gte = new Date(q.from);
    if (q.to)   match.createdAt.$lt  = new Date(q.to);
  }
  if (q.q && q.q.trim()) {
    const like = new RegExp(q.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    match.$or = [
      { patientName: like },
      { phone: like },
      { idProofNo: like },
      { cardNo: like },
      { doctorName: like },
    ];
  }
  return match;
}

function sortStage(sort) {
  switch (sort) {
    case "createdAt_asc": return { createdAt: 1 };
    case "amount_desc":   return { amount: -1 };
    case "amount_asc":    return { amount:  1 };
    case "createdAt_desc":
    default:              return { createdAt: -1 };
  }
}

function startOfDay(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function endOfDay(d = new Date())   { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); }
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate()-n); return d; }
function startOfMonth(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function startOfYear(d = new Date()) { return new Date(d.getFullYear(), 0, 1); }

async function sumRange(matchBase, from, to) {
  const match = { ...matchBase };
  match.createdAt = {};
  if (from) match.createdAt.$gte = from;
  if (to)   match.createdAt.$lt  = to;
  const a = await Payment.aggregate([
    { $match: match },
    { $group: { _id: null, amount: { $sum: "$amount" } } },
  ]);
  return a[0]?.amount || 0;
}

exports.search = (body) =>
  new Promise(async (resolve, reject) => {
    try {
      const page = Math.max(1, parseInt(body.page || 1, 10));
      const limit = Math.min(100, Math.max(10, parseInt(body.limit || 20, 10)));
      const skip = (page - 1) * limit;

      const match = buildMatch(body);
      const total = await Payment.countDocuments(match);

      const items = await Payment.find(match)
        .sort(sortStage(body.sort))
        .skip(skip)
        .limit(limit)
        .lean();

      // Summary amounts
      const now = new Date();
      const d0 = startOfDay(now);
      const d1 = endOfDay(now);
      const weekStart = daysAgo(7);
      const monthStart = startOfMonth(now);
      const yearStart = startOfYear(now);

      const inRange = await (async () => {
        // respect incoming from/to but still apply other filters (visitType/method/doctor/q)
        const matchIn = buildMatch({ ...body, page: 1, limit: 1 }); // buildMatch extracts from/to
        const a = await Payment.aggregate([
          { $match: matchIn },
          { $group: { _id: null, amount: { $sum: "$amount" } } },
        ]);
        return a[0]?.amount || 0;
      })();

      const [day, week, month, year, overall] = await Promise.all([
        sumRange(buildMatch({ ...body, from: null, to: null }), d0, d1),
        sumRange(buildMatch({ ...body, from: null, to: null }), weekStart, d1),
        sumRange(buildMatch({ ...body, from: null, to: null }), monthStart, d1),
        sumRange(buildMatch({ ...body, from: null, to: null }), yearStart, d1),
        sumRange(buildMatch({ ...body, from: null, to: null }), new Date(0), null),
      ]);

      return resolve({
        items,
        page,
        pages: Math.max(1, Math.ceil(total / limit)),
        total,
        amountTotals: { day, week, month, year, overall, inRange },
      });
    } catch (e) { return reject(e); }
  });

/* --------- PDF Export --------- */
const PDFDocument = require("pdfkit");

exports.exportPdf = (body) =>
  new Promise(async (resolve, reject) => {
    try {
      // reuse search but fetch up to 5000 rows for export
      const q = { ...body, page: 1, limit: 5000 };
      const { items, amountTotals } = await exports.search(q);

      const doc = new PDFDocument({ size: "A4", margin: 36 });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));

      // Header
      doc
        .fontSize(18)
        .fillColor("#0f8c92")
        .text("SMH Hospital — Payments Report", { align: "left" });
      doc.moveDown(0.25);
      doc
        .fontSize(10)
        .fillColor("#4c4c4c")
        .text(`Generated: ${new Date().toLocaleString()}`);
      doc.moveDown(0.5);

      // Filters line
      const f = [];
      if (body.q) f.push(`Query: "${body.q}"`);
      if (body.visitType && body.visitType !== "ALL") f.push(`Type: ${body.visitType}`);
      if (body.method && body.method !== "ALL") f.push(`Method: ${body.method}`);
      if (body.doctorId) f.push(`Doctor: ${body.doctorId}`);
      if (body.from) f.push(`From: ${new Date(body.from).toLocaleDateString()}`);
      if (body.to)   f.push(`To: ${new Date(body.to).toLocaleDateString()}`);
      if (f.length) {
        doc.fontSize(9).fillColor("#6a6a6a").text(f.join("  |  "));
        doc.moveDown(0.5);
      }

      // Totals
      doc
        .fontSize(11)
        .fillColor("#000")
        .text(
          `Totals — Day: ₹${amountTotals.day.toLocaleString("en-IN")}   Week: ₹${amountTotals.week.toLocaleString("en-IN")}   Month: ₹${amountTotals.month.toLocaleString("en-IN")}   Year: ₹${amountTotals.year.toLocaleString("en-IN")}   Overall: ₹${amountTotals.overall.toLocaleString("en-IN")}`
        );
      doc.moveDown(0.5);
      doc
        .fontSize(11)
        .text(`Filtered Range Total: ₹${amountTotals.inRange.toLocaleString("en-IN")}`);
      doc.moveDown(0.75);

      // Table header
      const headers = ["Date/Time", "Card", "Name", "Type", "Doctor", "Ailment", "Method", "Amount"];
      const widths = [90, 70, 110, 38, 90, 110, 50, 60];
      let x = doc.x, y = doc.y;
      doc.rect(x, y, 522, 20).fill("#f2f3f5").stroke("#cbd2d9");
      doc.fillColor("#4c4c4c").fontSize(9);
      let tx = x + 4;
      headers.forEach((h, i) => {
        doc.text(h, tx, y + 6, { width: widths[i], ellipsis: true });
        tx += widths[i];
      });
      y += 22;

      // Rows
      items.forEach((p) => {
        const row = [
          new Date(p.createdAt).toLocaleString(),
          p.cardNo,
          p.patientName || "",
          p.visitType,
          p.doctorName || "",
          p.complaints || "",
          p.method,
          `₹${(p.amount || 0).toLocaleString("en-IN")}`,
        ];
        let rx = x + 4;
        doc.fillColor("#000");
        row.forEach((val, i) => {
          doc.text(String(val), rx, y, { width: widths[i], ellipsis: true });
          rx += widths[i];
        });
        y += 18;
        if (y > 780) { doc.addPage(); y = doc.y; }
      });

      doc.end();
    } catch (e) { return reject(e); }
  });
