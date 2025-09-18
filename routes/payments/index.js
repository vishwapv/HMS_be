// routes/payments/index.js
var express = require("express");
var PaymentController = require("../../modules/payment");
const Report = require("../../modules/paymentsReport");
var verifyToken = require("../../verifyToken/index");



module.exports = function (passport) {
  var router = express.Router();

  // Flexible search
  router.post("/search", (req, res) => {
    PaymentController.searchPatients(req.body)
      .then((result) => res.status(200).json({ message: "Search success", data: result }))
      .catch((e) => res.status(400).json({ e }));
  });

  // Exact preview by card
  router.post("/preview", (req, res) => {
    PaymentController.previewByCard(req.body.cardNo)
      .then((result) => res.status(200).json({ message: "Preview success", data: result }))
      .catch((e) => res.status(400).json({ e }));
  });

  // Create payment
  router.post("/", (req, res) => {
    PaymentController.create(req.body)
      .then((result) => res.status(200).json({ message: "Payment recorded", data: result }))
      .catch((e) => res.status(400).json({ e }));
  });

  // List by card
  router.get("/:cardNo", (req, res) => {
    PaymentController.listByCard(req.params.cardNo)
      .then((rows) => res.status(200).json({ message: "OK", data: rows }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.post("/export", /* verifyToken, */ async (req, res) => {
    try {
      const pdf = await Report.exportPdf(req.body);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="payments-report.pdf"');
      return res.status(200).send(pdf);
    } catch (e) {
      return res.status(400).json({ e });
    }
  });

  return router;
};
