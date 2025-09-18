var express = require("express");
var verifyToken = require("../../verifyToken/index");
var requireRole = require("../../middleware/requireRoles");
var PatientModule = require("../../modules/patient");

module.exports = function () {
  var router = express.Router();

  // All patient routes require auth
  router.use(verifyToken);

  // Receptionist & Admin can create/update
  router.post("/", requireRole("receptionist", "admin"), (req, res) => {
    PatientModule.upsert(req.body)
      .then((patient) => res.status(200).json({ message: "ok", data: { patient } }))
      .catch((e) => res.status(400).json({ e }));
  });

  // Read by card (any logged-in role)
  router.get("/:cardNo", (req, res) => {
    PatientModule.findByCard(req.params.cardNo)
      .then((patient) => res.status(200).json({ message: "ok", data: { patient } }))
      .catch((e) => res.status(400).json({ e }));
  });

  // Visit history (any logged-in role)
  router.get("/:cardNo/visits", (req, res) => {
    PatientModule.getVisits(req.params.cardNo)
      .then((visits) => res.status(200).json({ message: "ok", data: { visits } }))
      .catch((e) => res.status(400).json({ e }));
  });

  // Add visit (receptionist & admin)
  router.post("/visit", requireRole("receptionist", "admin"), (req, res) => {
    PatientModule.addVisit(req.body)
      .then((visit) => res.status(200).json({ message: "ok", data: { visit } }))
      .catch((e) => res.status(400).json({ e }));
  });

  // Doctors (any logged-in role)
  router.get("/__docs/list", (req, res) => { // internal, not used
    PatientModule.listDoctors()
      .then((doctors) => res.status(200).json({ message: "ok", data: { doctors } }))
      .catch((e) => res.status(400).json({ e }));
  });

  return router;
};
