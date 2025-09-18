// utils/auth.js
const jwt = require("jsonwebtoken");
const keys = require("../config/keys");
const { ROLE_PERMISSIONS } = require("../config/roles");

// Build a consistent JWT payload; adds role + permissions while keeping your fields.
function buildClaims(user, profile) {
  const role = profile?.profile_type || "receptionist";
  const permissions = ROLE_PERMISSIONS[role] || [];

  return {
    user_id: user.id,
    profile_id: profile?._id,
    email: profile?.email || user.email,
    mobile: user.mobile,
    fullname: profile?.fullname,
    profiles: user.profiles,
    profile_type: role,
    role,                  // <— explicit role claim
    permissions,           // <— scalable capability list
    profile_pic: profile?.profile_pic,
    acceptTOS: user.acceptTOS,
    acceptPP: user.acceptPP,
  };
}

// Access token (shorter) + refresh token (longer).
function signAccessToken(payload, cb) {
  jwt.sign(
    payload,
    keys.secretOrKey,
    { expiresIn: keys.accessTokenTTL || 60 * 60 * 4 }, // default 4h
    cb
  );
}

function signRefreshToken(payload, cb) {
  // keep refresh payload minimal
  const rp = { user_id: payload.user_id, role: payload.role, tokenType: "refresh" };
  jwt.sign(
    rp,
    keys.refreshSecretOrKey || keys.secretOrKey,
    { expiresIn: keys.refreshTokenTTL || "30d" },
    cb
  );
}

module.exports = { buildClaims, signAccessToken, signRefreshToken };
