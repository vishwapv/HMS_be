// routes/payments/report.js
const express = require("express");
const Report = require("../../modules/paymentsReport"); // <- module from earlier
// const verifyToken = require("../../utils/verifyToken"); // keep protected if you want

module.exports = function reportRoutes(passport) {
  const router = express.Router();

  // Search table (POST /api/v0/payments/search)
  router.post("/search", /* verifyToken, */ (req, res) => {
    Report.search(req.body)
      .then((data) => res.status(200).json({ message: "OK", data }))
      .catch((e) => res.status(404).json({ e }));
  });

  // Export PDF (POST /api/v0/payments/export)
  router.post("/export", /* verifyToken, */ async (req, res) => {
    try {
      const pdf = await Report.exportPdf(req.body);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="payments-report.pdf"');
      return res.status(200).send(pdf);
    } catch (e) {
      return res.status(404).json({ e });
    }
  });

  return router;
};
