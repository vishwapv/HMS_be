const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const VisitSchema = new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "patients", required: true },
  cardNo: { type: String, required: true, index: true },
  visitType: { type: String, enum: ["OPD","IPD"], required: true },
  doctorId: { type: String },
  doctorName: { type: String },
  complaints: { type: String, required: true },
}, { timestamps: true });

VisitSchema.index({ cardNo: 1, createdAt: -1 });
module.exports = mongoose.model("visits", VisitSchema);
