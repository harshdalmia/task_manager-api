const express = require("express");

const DashboardController = require("../controllers/dashboardController");
const { authenticate, authorize } = require("../middleware/auth");
const { dashboardQueryValidator } = require("../middleware/validators");

const router = express.Router();

router.use(authenticate);

router.get(
  "/summary",
  authorize("viewer", "analyst", "admin"),
  dashboardQueryValidator,
  DashboardController.summary
);

module.exports = router;
