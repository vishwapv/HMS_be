// modules/patient.js
const Patient = require("../models/Patient");
const Visit = require("../models/Visit");
const Doctor = require("../models/Doctor");
const Counter = require("../models/Counter"); // ⬅️ NEW

/* -------- helpers -------- */
function pad(n, w = 2) {                  // "01", "02", ...
  return String(n).padStart(w, "0");
}

// Atomically get the next sequential card number: SMH-01, SMH-02, ...
async function generateSequentialCardNo() {
  const doc = await Counter.findOneAndUpdate(
    { _id: "patient_card" },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();

  // Minimum width 2 (SMH-01). If it grows beyond 99, expand width automatically.
  const width = Math.max(2, String(doc.seq).length);
  return `SMH-${pad(doc.seq, width)}`;
}

function computeAge(dob) {
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const md = now.getMonth() - dob.getMonth();
  if (md < 0 || (md === 0 && now.getDate() < dob.getDate())) age--;
  return Math.max(0, age);
}

/* -------- API functions -------- */
exports.findByCard = (cardNo) =>
  new Promise((resolve, reject) => {
    Patient.findOne({ cardNo, is_active: { $ne: 3 } })
      .then((p) => resolve(p || null))
      .catch(reject);
  });

/**
 * Upsert rules:
 * - If body.cardNo is provided:
 *    - If a patient with that cardNo exists:
 *        - If body._id matches that patient's _id => UPDATE that patient
 *        - Else => REJECT { code: "PATIENT_EXISTS", ... }
 *    - If no patient with that cardNo => CREATE (or update by _id if provided)
 * - If body.cardNo is NOT provided => CREATE with sequential card SMH-XX
 */
exports.upsert = (body) =>
  new Promise(async (resolve, reject) => {
    try {
      const phoneRe = /^\d{10}$/;
      if (!body.fullName || !body.gender || !body.dob || !body.phone) {
        return reject({ message: "fullName, gender, dob, phone are required" });
      }
      if (!phoneRe.test(body.phone)) {
        return reject({ message: "phone must be 10 digits (India)" });
      }

      const incomingId = body._id ? String(body._id) : null;
      let cardNo = (body.cardNo || "").trim();

      // optional format check if cardNo is supplied manually:
      const cardFormat = /^SMH-\d+$/;
      if (cardNo && !cardFormat.test(cardNo)) {
        return reject({
          message: "cardNo must be in the format SMH-<number> (e.g., SMH-01)",
        });
      }

      // Helper to copy fields
      const assignFields = (doc) => {
        doc.fullName = body.fullName;
        doc.gender = body.gender;
        doc.dob = new Date(body.dob);
        doc.age = computeAge(new Date(body.dob));
        doc.phone = body.phone;
        doc.idProofType = body.idProofType;
        doc.idProofNo = body.idProofNo;
        doc.address = body.address;
      };

      if (cardNo) {
        const existingByCard = await Patient.findOne({ cardNo });

        if (existingByCard) {
          if (incomingId && String(existingByCard._id) === incomingId) {
            // Update same patient
            assignFields(existingByCard);
            await existingByCard.save();
            return resolve(existingByCard);
          } else {
            // Duplicate card for different patient
            return reject({
              code: "PATIENT_EXISTS",
              message:
                "Patient already present in the database for this card number",
              cardNo,
            });
          }
        }

        // No patient with this cardNo exists.
        if (incomingId) {
          const toUpdate = await Patient.findById(incomingId);
          if (!toUpdate) return reject({ message: "Patient to update not found" });
          toUpdate.cardNo = cardNo;
          assignFields(toUpdate);
          await toUpdate.save();
          return resolve(toUpdate);
        }

        // Create with provided (free) card number
        const created = new Patient({
          cardNo,
          fullName: body.fullName,
          gender: body.gender,
          dob: new Date(body.dob),
          age: computeAge(new Date(body.dob)),
          phone: body.phone,
          idProofType: body.idProofType,
          idProofNo: body.idProofNo,
          address: body.address,
        });
        await created.save();
        return resolve(created);
      } else {
        // No card provided -> sequential SMH-XX
        cardNo = await generateSequentialCardNo();

        if (incomingId) {
          const toUpdate = await Patient.findById(incomingId);
          if (!toUpdate) return reject({ message: "Patient to update not found" });
          toUpdate.cardNo = cardNo;
          assignFields(toUpdate);
          await toUpdate.save();
          return resolve(toUpdate);
        } else {
          const created = new Patient({
            cardNo,
            fullName: body.fullName,
            gender: body.gender,
            dob: new Date(body.dob),
            age: computeAge(new Date(body.dob)),
            phone: body.phone,
            idProofType: body.idProofType,
            idProofNo: body.idProofNo,
            address: body.address,
          });
          await created.save();
          return resolve(created);
        }
      }
    } catch (e) {
      // Handle duplicate key error gracefully too (unique index on cardNo)
      if (e && e.code === 11000 && e.keyPattern && e.keyPattern.cardNo) {
        return reject({
          code: "PATIENT_EXISTS",
          message:
            "Patient already present in the database for this card number",
        });
      }
      return reject(e);
    }
  });

exports.getVisits = (cardNo) =>
  new Promise((resolve, reject) => {
    Visit.find({ cardNo })
      .sort({ createdAt: -1 })
      .then((v) => resolve(v))
      .catch(reject);
  });

exports.addVisit = (body) =>
  new Promise(async (resolve, reject) => {
    try {
      const patient = await Patient.findOne({
        _id: body.patient,
        cardNo: body.cardNo,
      });
      if (!patient) return reject({ message: "Patient not found for card" });
      if (!["OPD", "IPD"].includes(body.visitType))
        return reject({ message: "visitType must be OPD or IPD" });
      const v = new Visit({
        patient: patient._id,
        cardNo: patient.cardNo,
        visitType: body.visitType,
        doctorId: body.doctorId || null,
        doctorName: body.doctorName || null,
        complaints: body.complaints,
      });
      await v.save();
      return resolve(v);
    } catch (e) {
      return reject(e);
    }
  });

exports.listDoctors = () =>
  new Promise(async (resolve, reject) => {
    try {
      const count = await Doctor.countDocuments();
      if (count === 0) {
        await Doctor.insertMany([
          { name: "Dr. A. Kumar", dept: "General Medicine", active: true },
          { name: "Dr. P. Rao", dept: "Orthopedics", active: true },
          { name: "Dr. S. Mehta", dept: "ENT", active: true },
        ]);
      }
      const docs = await Doctor.find({ active: true }).sort({ name: 1 });
      resolve(docs);
    } catch (e) {
      reject(e);
    }
  });
