const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PaymentSchema = new Schema(
  {
    cardNo: { type: String, index: true, required: true },
    patientId: { type: Schema.Types.ObjectId, ref: "patients", index: true },
    patientName: { type: String, index: true },
    phone: { type: String, index: true },
    idProofNo: { type: String, index: true },

    visitId: { type: Schema.Types.ObjectId, ref: "visits" },
    visitType: { type: String, enum: ["OPD", "IPD"], index: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "doctors", index: true },
    doctorName: { type: String, index: true },
    complaints: { type: String },                 // ailment
    lengthOfStayDays: { type: Number, default: null }, // optional

    amount: { type: Number, required: true, index: true },
    method: { type: String, enum: ["CASH", "UPI", "CARD"], index: true },
    dept: { type: String }, // optional: OPD/IPD/Pharmacy/Lab/Imaging
  },
  { timestamps: true }
);

PaymentSchema.index({ createdAt: 1 });
module.exports = mongoose.model("payments", PaymentSchema);
