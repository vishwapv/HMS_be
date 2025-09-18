const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const UserSchema = new Schema({
  email: { type:String, required:true, index: true },
  password: { type:String, required:true },

  is_active: { type:Number, default:0 },
  profiles: { type:Array },   // keeping your structure as-is

  createdAt: { type:Date, default: Date.now },
  updatedAt: { type:Date, default: Date.now }
});

// NOTE: if you use "mobile" elsewhere (deleteUser, verifyToken), make sure the field exists.
UserSchema.index({ mobile:1, is_active:1 });

module.exports = mongoose.model("users", UserSchema);
