// models/DoctorAttendance.js
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const DoctorAttendanceSchema = new Schema(
  {
    doctorId: { type: Schema.Types.ObjectId, ref: "doctors", required: true, index: true },
    date: { type: Date, required: true }, // store midnight date
    checkInAt: { type: Date, default: null },
    checkOutAt: { type: Date, default: null },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

DoctorAttendanceSchema.index({ doctorId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("doctor_attendance", DoctorAttendanceSchema);
