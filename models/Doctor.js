const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const DoctorSchema = new Schema({
  name: { type: String, required: true },
  dept: { type: String, required: true },
  active: { type: Boolean, default: true },
}, { timestamps: true });

DoctorSchema.index({ active: 1 });
module.exports = mongoose.model("doctors", DoctorSchema);
