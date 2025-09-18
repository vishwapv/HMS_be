// middleware/authorize.js
// Use AFTER verifyToken so req.decodedBody is present.
module.exports = (...allowedRoles) => (req, res, next) => {
  const decoded = req.decodedBody || {};
  const role = decoded.role || decoded.profile_type; // backward compatibility

  if (!role) return res.status(401).json({ error: true, message: "Unauthenticated" });
  if (role === "admin") return next(); // admin sees everything
  if (allowedRoles.length === 0) return next(); // open
  if (allowedRoles.includes(role)) return next();

  return res.status(403).json({ error: true, message: "Forbidden: insufficient role" });
};
