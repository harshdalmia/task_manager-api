const express = require("express");

const AuthController = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const { loginValidator, registerValidator } = require("../middleware/validators");

const router = express.Router();

router.post("/register", authLimiter, registerValidator, AuthController.register);
router.post("/login", authLimiter, loginValidator, AuthController.login);
router.get("/me", authenticate, AuthController.me);

module.exports = router;
