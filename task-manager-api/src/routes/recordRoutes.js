const express = require("express");

const RecordController = require("../controllers/recordController");
const { authenticate, authorize } = require("../middleware/auth");
const {
  createRecordValidator,
  idParamValidator,
  recordListValidator,
  updateRecordValidator,
} = require("../middleware/validators");

const router = express.Router();

router.use(authenticate);

router.get("/", authorize("analyst", "admin"), recordListValidator, RecordController.index);
router.get("/:id", authorize("analyst", "admin"), idParamValidator, RecordController.show);
router.post("/", authorize("admin"), createRecordValidator, RecordController.create);
router.patch("/:id", authorize("admin"), idParamValidator, updateRecordValidator, RecordController.update);
router.delete("/:id", authorize("admin"), idParamValidator, RecordController.destroy);

module.exports = router;
