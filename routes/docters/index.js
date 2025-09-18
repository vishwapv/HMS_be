// routes/doctors/index.js
var express = require("express");
var DoctorController = require("../../modules/doctor");

module.exports = function (passport) {
  var router = express.Router();

  router.get("/", (_req, res) => {
    DoctorController.list()
      .then((rows) => res.status(200).json({ message: "OK", data: { doctors: rows } }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.get("/search", (req, res) => {
    DoctorController.search(req.query)
      .then((rows) => res.status(200).json({ message: "OK", data: { doctors: rows } }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.post("/", (req, res) => {
    DoctorController.create(req.body)
      .then((row) => res.status(200).json({ message: "Created", data: { doctor: row } }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.put("/:id", (req, res) => {
    DoctorController.update(req.params.id, req.body)
      .then((row) => res.status(200).json({ message: "Updated", data: { doctor: row } }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.patch("/:id/active", (req, res) => {
    DoctorController.toggleActive(req.params.id, req.body.active)
      .then((row) => res.status(200).json({ message: "Toggled", data: { doctor: row } }))
      .catch((e) => res.status(400).json({ e }));
  });

  // Attendance
  router.post("/:id/checkin", (req, res) => {
    DoctorController.checkIn(req.params.id, req.body.notes)
      .then((row) => res.status(200).json({ message: "Checked in", data: { attendance: row } }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.post("/:id/checkout", (req, res) => {
    DoctorController.checkOut(req.params.id, req.body.notes)
      .then((row) => res.status(200).json({ message: "Checked out", data: { attendance: row } }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.get("/attendance/today", (_req, res) => {
    DoctorController.attendanceToday()
      .then((rows) => res.status(200).json({ message: "OK", data: { rows } }))
      .catch((e) => res.status(400).json({ e }));
  });

  router.get("/attendance", (req, res) => {
    const { from, to } = req.query;
    DoctorController.attendanceRange(from, to)
      .then((rows) => res.status(200).json({ message: "OK", data: { rows } }))
      .catch((e) => res.status(400).json({ e }));
  });

  return router;
};
