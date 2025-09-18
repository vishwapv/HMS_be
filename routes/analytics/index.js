// routes/analytics/index.js
var express = require("express");
const Analytics = require("../../modules/analytics");
var verifyToken = require("../../verifyToken/index");

module.exports = function (passport) {
  var router = express.Router();

  router.get("/reception", /* verifyToken, */ (_req, res) => {
    Analytics.receptionSummary()
      .then((data) => res.status(200).json({ message: "OK", data }))
      .catch((e) => res.status(400).json({ e }));
  });

  // NEW: period filter => ?period=day|week|month|year|overall
  router.get("/admin", /* verifyToken, */ (req, res) => {
    const period = String(req.query.period || "month").toLowerCase();
    Analytics.adminSummary(period)
      .then((data) => res.status(200).json({ message: "OK", data }))
      .catch((e) => res.status(400).json({ e }));
  });

  return router;
};
