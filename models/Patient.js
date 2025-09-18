const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PatientSchema = new Schema({
  cardNo: { type: String, unique: true, index: true, required: true }, // SMH-YYYYMMDD-XXXXXX
  fullName: { type: String, required: true },
  gender: { type: String, enum: ["Male", "Female", "Other"], required: true },
  dob: { type: Date, required: true },
  age: { type: Number },
  phone: { type: String, required: true }, // 10-digit
  idProofType: { type: String },
  idProofNo: { type: String },
  address: { type: String },
  is_active: { type: Number, default: 1 },
}, { timestamps: true });

PatientSchema.index({ phone: 1 });
module.exports = mongoose.model("patients", PatientSchema);
