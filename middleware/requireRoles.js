module.exports = function requireRole(...roles) {
  return function(req, res, next) {
    const role = req.decodedBody && req.decodedBody.role;
    if (!role) return res.status(401).json({ error: true, message: "Unauthenticated" });
    if (roles.includes(role) || role === "admin") return next();
    return res.status(403).json({ error: true, message: "Forbidden for your role" });
  };
};
