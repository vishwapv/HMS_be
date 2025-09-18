const mongoose = require("mongoose");
const { ROLES } = require("../config/roles"); // ["admin","receptionist","pharmacy"]
const Schema = mongoose.Schema;

const ProfileSchema = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
  email: { type: String, required: true, index: true },
  fullname: { type: String },

  // <-- This is the role your tokens are built from
  profile_type: {
    type: String,
    enum: ROLES,               // keep scalable; add new roles in config/roles.js
    default: "receptionist",
    index: true
  },

  // you already reference this in register(): { is_active: { $ne: 3 } }
  is_active: { type: Number, default: 1 }, // 1 active, 3 deleted, etc.

  profile_pic: { type: String },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("profiles", ProfileSchema);
