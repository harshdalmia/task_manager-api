const express = require("express");

const UserController = require("../controllers/userController");
const { authenticate, authorize } = require("../middleware/auth");
const {
  createUserValidator,
  idParamValidator,
  updateUserValidator,
  userListValidator,
} = require("../middleware/validators");

const router = express.Router();

router.use(authenticate);

router.get("/", authorize("admin"), userListValidator, UserController.index);
router.post("/", authorize("admin"), createUserValidator, UserController.create);
router.get("/:id", idParamValidator, UserController.show);
router.patch("/:id", idParamValidator, updateUserValidator, UserController.update);
router.delete("/:id", idParamValidator, authorize("admin"), UserController.destroy);

module.exports = router;
