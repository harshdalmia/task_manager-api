const AuthService = require("../services/authService");
const UserModel = require("../models/userModel");
const { sendError } = require("../utils/response");

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendError(
      res,
      401,
      "Authentication required. Please provide a Bearer token."
    );
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = AuthService.verifyToken(token);
    const user = UserModel.findById(payload.sub);

    if (!user) {
      return sendError(res, 401, "User account no longer exists.");
    }

    if (user.status !== "active") {
      return sendError(
        res,
        403,
        "Your account is inactive. Please contact an administrator."
      );
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, 401, "Token has expired. Please log in again.");
    }

    return sendError(res, 401, "Invalid token.");
  }
}

function authorize(...allowedRoles) {
  return function authorizeRoles(req, res, next) {
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        `Access denied. Allowed roles: ${allowedRoles.join(", ")}.`
      );
    }

    next();
  };
}

module.exports = { authenticate, authorize };
