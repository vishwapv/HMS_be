// config/roles.js
// Central place to manage roles & capabilities. Easy to extend later.

module.exports = {
  ROLES: ["admin", "receptionist", "pharmacy"],

  // Lightweight permission map (expand anytime).
  ROLE_PERMISSIONS: {
    admin: ["*"], // full access
    receptionist: [
      "patients.read",
      "patients.create",
      "patients.repeat-count",
    ],
    pharmacy: ["pharmacy.read", "pharmacy.update"],
  },

  DEFAULT_ROLE: "receptionist",
};
