// modules/doctor.js
const Doctor = require("../models/Doctor");
const DoctorAttendance = require("../models/DoctorAttendance");

/* ---------- Helpers ---------- */
function dateOnly(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/* ---------- CRUD ---------- */
exports.create = (body) =>
  new Promise(async (resolve, reject) => {
    try {
      const { name, dept } = body;
      if (!name || !dept) return reject({ message: "name and dept are required" });

      const doc = new Doctor({
        name: name.trim(),
        dept: dept.trim(),
        specialty: (body.specialty || "").trim(),
        phone: (body.phone || "").trim(),
        email: (body.email || "").trim(),
        fee: body.fee != null ? Number(body.fee) : null,
        active: body.active !== false,
      });
      await doc.save();
      resolve(doc);
    } catch (e) { reject(e); }
  });

exports.update = (id, body) =>
  new Promise(async (resolve, reject) => {
    try {
      const doc = await Doctor.findById(id);
      if (!doc) return reject({ message: "Doctor not found" });
      if (body.name != null) doc.name = body.name.trim();
      if (body.dept != null) doc.dept = body.dept.trim();
      if (body.specialty != null) doc.specialty = body.specialty.trim();
      if (body.phone != null) doc.phone = body.phone.trim();
      if (body.email != null) doc.email = body.email.trim();
      if (body.fee != null) doc.fee = Number(body.fee);
      if (body.active != null) doc.active = !!body.active;
      await doc.save();
      resolve(doc);
    } catch (e) { reject(e); }
  });

exports.toggleActive = (id, active) =>
  new Promise(async (resolve, reject) => {
    try {
      const doc = await Doctor.findByIdAndUpdate(
        id, { $set: { active: !!active } }, { new: true }
      );
      if (!doc) return reject({ message: "Doctor not found" });
      resolve(doc);
    } catch (e) { reject(e); }
  });

exports.list = () =>
  new Promise((resolve, reject) => {
    Doctor.find({}).sort({ name: 1 }).then((rows) => resolve(rows)).catch(reject);
  });

exports.search = (q) =>
  new Promise((resolve, reject) => {
    const or = [];
    if (q?.name) or.push({ name: { $regex: q.name.trim(), $options: "i" } });
    if (q?.dept) or.push({ dept: { $regex: q.dept.trim(), $options: "i" } });
    if (q?.specialty) or.push({ specialty: { $regex: q.specialty.trim(), $options: "i" } });
    if (q?.phone) or.push({ phone: { $regex: q.phone.trim(), $options: "i" } });
    Doctor.find(or.length ? { $or: or } : { _id: null })
      .sort({ name: 1 })
      .limit(25)
      .then((rows) => resolve(rows))
      .catch(reject);
  });

/* ---------- Attendance ---------- */
exports.checkIn = (doctorId, notes) =>
  new Promise(async (resolve, reject) => {
    try {
      const doc = await Doctor.findById(doctorId);
      if (!doc) return reject({ message: "Doctor not found" });

      const today = dateOnly();
      let row = await DoctorAttendance.findOne({ doctorId, date: today });
      if (!row) {
        row = new DoctorAttendance({ doctorId, date: today, checkInAt: new Date(), notes: notes || "" });
      } else {
        if (row.checkInAt) return reject({ message: "Already checked in today" });
        row.checkInAt = new Date();
        if (notes) row.notes = notes;
      }
      await row.save();
      resolve(row);
    } catch (e) { reject(e); }
  });

exports.checkOut = (doctorId, notes) =>
  new Promise(async (resolve, reject) => {
    try {
      const today = dateOnly();
      const row = await DoctorAttendance.findOne({ doctorId, date: today });
      if (!row || !row.checkInAt) return reject({ message: "Doctor not checked in today" });
      if (row.checkOutAt) return reject({ message: "Already checked out" });
      row.checkOutAt = new Date();
      if (notes) row.notes = notes;
      await row.save();
      resolve(row);
    } catch (e) { reject(e); }
  });

exports.attendanceToday = () =>
  new Promise((resolve, reject) => {
    const today = dateOnly();
    DoctorAttendance.find({ date: today })
      .populate("doctorId")
      .sort({ createdAt: -1 })
      .then((rows) => resolve(rows))
      .catch(reject);
  });

exports.attendanceRange = (from, to) =>
  new Promise((resolve, reject) => {
    const start = dateOnly(new Date(from));
    const end = dateOnly(new Date(to));
    DoctorAttendance.find({ date: { $gte: start, $lte: end } })
      .populate("doctorId")
      .sort({ date: -1 })
      .then((rows) => resolve(rows))
      .catch(reject);
  });
