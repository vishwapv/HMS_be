// modules/payment.js
const Patient = require("../models/Patient");
const Visit = require("../models/Visit");
const Doctor = require("../models/Doctor");
const Payment = require("../models/Payment");

// helper to build preview from patient + latest visit
async function buildPreview(p) {
  const lastVisit = await Visit.findOne({ cardNo: p.cardNo }).sort({ createdAt: -1 });
  let docName = "", docId = null;
  if (lastVisit?.doctorId) {
    const d = await Doctor.findById(lastVisit.doctorId);
    if (d) { docName = d.name; docId = d._id; }
  }
  return {
    cardNo: p.cardNo,
    patientId: p._id,
    patientName: p.fullName,
    phone: p.phone,
    age: p.age,
    gender: p.gender,
    visitId: lastVisit?._id || null,
    visitType: lastVisit?.visitType || null,
    doctorId: docId,
    doctorName: lastVisit?.doctorName || docName || null,
    complaints: lastVisit?.complaints || "",
  };
}

/** Exact preview by Card No (existing) */
exports.previewByCard = (cardNo) =>
  new Promise(async (resolve, reject) => {
    try {
      if (!cardNo) return reject({ message: "cardNo is required" });
      const p = await Patient.findOne({ cardNo, is_active: { $ne: 3 } });
      if (!p) return reject({ message: "Patient not found" });
      const preview = await buildPreview(p);
      return resolve(preview);
    } catch (e) { return reject(e); }
  });

/**
 * Flexible search for Reception: card/name/phone/idProof
 * body: { cardNo?, name?, phone?, idProofNo?, idProofType? }
 */
exports.searchPatients = (body) =>
  new Promise(async (resolve, reject) => {
    try {
      const q = { is_active: { $ne: 3 } };
      const or = [];

      if (body.cardNo && String(body.cardNo).trim()) {
        or.push({ cardNo: String(body.cardNo).trim() });
      }
      if (body.name && String(body.name).trim()) {
        or.push({ fullName: { $regex: String(body.name).trim(), $options: "i" } });
      }
      if (body.phone && String(body.phone).trim()) {
        const phone = String(body.phone).trim();
        if (/^\d{10}$/.test(phone)) {
          or.push({ phone });
        } else if (/^\d{3,10}$/.test(phone)) {
          // allow last-digits partial search
          or.push({ phone: { $regex: phone + "$" } });
        }
      }
      if (body.idProofNo && String(body.idProofNo).trim()) {
        const idNo = String(body.idProofNo).trim();
        or.push({ idProofNo: { $regex: idNo, $options: "i" } });
      }
      if (body.idProofType && String(body.idProofType).trim()) {
        or.push({ idProofType: String(body.idProofType).trim() });
      }

      if (or.length > 0) q["$or"] = or;
      // avoid returning full collection on empty query
      const rows = await Patient.find(or.length ? q : { _id: null }).limit(25).sort({ updatedAt: -1 });
      const previews = await Promise.all(rows.map(buildPreview));
      return resolve(previews);
    } catch (e) { return reject(e); }
  });

/** Create a payment entry (existing) */
exports.create = (body) =>
  new Promise(async (resolve, reject) => {
    try {
      const required = ["cardNo", "method", "amount"];
      for (const k of required) {
        if (body[k] === undefined || body[k] === null || body[k] === "")
          return reject({ message: `${k} is required` });
      }
      if (!["CASH", "CARD", "UPI"].includes(body.method))
        return reject({ message: "method must be CASH, CARD or UPI" });
      if (Number(body.amount) <= 0)
        return reject({ message: "amount must be > 0" });
      if (body.method === "UPI" && body.upiId && !/^[\w.-]+@[\w.-]+$/.test(body.upiId))
        return reject({ message: "upiId format invalid" });

      const p = await Patient.findOne({ cardNo: body.cardNo, is_active: { $ne: 3 } });
      if (!p) return reject({ message: "Patient not found for this card" });

      const payment = new Payment({
        cardNo: p.cardNo,
        patientId: p._id,
        patientName: p.fullName,
        visitId: body.visitId || null,
        visitType: body.visitType || null,
        doctorId: body.doctorId || null,
        doctorName: body.doctorName || null,
        method: body.method,
        amount: Number(body.amount),
        upiId: body.upiId || "",
        notes: body.notes || "",
      });

      await payment.save();
      return resolve(payment);
    } catch (e) { return reject(e); }
  });

/** Optional: list payments by card */
exports.listByCard = (cardNo) =>
  new Promise((resolve, reject) => {
    Payment.find({ cardNo }).sort({ createdAt: -1 })
      .then((rows) => resolve(rows))
      .catch(reject);
  });
