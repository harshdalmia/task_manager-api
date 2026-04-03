const { body, param, query, validationResult } = require("express-validator");

const roles = ["viewer", "analyst", "admin"];
const statuses = ["active", "inactive"];
const recordTypes = ["income", "expense"];
const trendTypes = ["month", "week"];

function isDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Must use YYYY-MM-DD format.");
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  if (
    Number.isNaN(parsed.valueOf()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new Error("Must be a real calendar date.");
  }

  return true;
}

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: "Validation failed.",
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
      })),
    });
  }

  next();
}

const idParamValidator = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("id must be a positive integer.")
    .toInt(),
  validate,
];

const registerValidator = [
  body("name").trim().notEmpty().withMessage("Name is required."),
  body("email").isEmail().normalizeEmail().withMessage("A valid email is required."),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters."),
  body("role")
    .optional()
    .isIn(roles)
    .withMessage("Role must be viewer, analyst, or admin."),
  validate,
];

const loginValidator = [
  body("email").isEmail().normalizeEmail().withMessage("A valid email is required."),
  body("password").notEmpty().withMessage("Password is required."),
  validate,
];

const userListValidator = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer.")
    .toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be between 1 and 100.")
    .toInt(),
  query("search").optional().isString().trim(),
  query("role")
    .optional()
    .isIn(roles)
    .withMessage("role must be viewer, analyst, or admin."),
  query("status")
    .optional()
    .isIn(statuses)
    .withMessage("status must be active or inactive."),
  validate,
];

const createUserValidator = [
  body("name").trim().notEmpty().withMessage("Name is required."),
  body("email").isEmail().normalizeEmail().withMessage("A valid email is required."),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters."),
  body("role")
    .optional()
    .isIn(roles)
    .withMessage("Role must be viewer, analyst, or admin."),
  body("status")
    .optional()
    .isIn(statuses)
    .withMessage("Status must be active or inactive."),
  validate,
];

const updateUserValidator = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty."),
  body("email")
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage("A valid email is required."),
  body("password")
    .optional()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters."),
  body("role")
    .optional()
    .isIn(roles)
    .withMessage("Role must be viewer, analyst, or admin."),
  body("status")
    .optional()
    .isIn(statuses)
    .withMessage("Status must be active or inactive."),
  validate,
];

const createRecordValidator = [
  body("amount")
    .isFloat({ gt: 0 })
    .withMessage("amount must be greater than 0.")
    .toFloat(),
  body("type")
    .isIn(recordTypes)
    .withMessage("type must be income or expense."),
  body("category").trim().notEmpty().withMessage("category is required."),
  body("record_date")
    .custom(isDateOnly)
    .withMessage("record_date must be a valid date in YYYY-MM-DD format."),
  body("notes")
    .optional({ nullable: true })
    .isString()
    .withMessage("notes must be a string.")
    .isLength({ max: 500 })
    .withMessage("notes cannot exceed 500 characters."),
  validate,
];

const updateRecordValidator = [
  body("amount")
    .optional()
    .isFloat({ gt: 0 })
    .withMessage("amount must be greater than 0.")
    .toFloat(),
  body("type")
    .optional()
    .isIn(recordTypes)
    .withMessage("type must be income or expense."),
  body("category")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("category cannot be empty."),
  body("record_date")
    .optional()
    .custom(isDateOnly)
    .withMessage("record_date must be a valid date in YYYY-MM-DD format."),
  body("notes")
    .optional({ nullable: true })
    .isString()
    .withMessage("notes must be a string.")
    .isLength({ max: 500 })
    .withMessage("notes cannot exceed 500 characters."),
  validate,
];

const recordListValidator = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer.")
    .toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be between 1 and 100.")
    .toInt(),
  query("search").optional().isString().trim(),
  query("type")
    .optional()
    .isIn(recordTypes)
    .withMessage("type filter must be income or expense."),
  query("category").optional().isString().trim(),
  query("from")
    .optional()
    .custom(isDateOnly)
    .withMessage("from must be a valid date in YYYY-MM-DD format."),
  query("to")
    .optional()
    .custom(isDateOnly)
    .withMessage("to must be a valid date in YYYY-MM-DD format."),
  query("minAmount")
    .optional()
    .isFloat({ gt: 0 })
    .withMessage("minAmount must be greater than 0.")
    .toFloat(),
  query("maxAmount")
    .optional()
    .isFloat({ gt: 0 })
    .withMessage("maxAmount must be greater than 0.")
    .toFloat(),
  validate,
];

const dashboardQueryValidator = [
  query("from")
    .optional()
    .custom(isDateOnly)
    .withMessage("from must be a valid date in YYYY-MM-DD format."),
  query("to")
    .optional()
    .custom(isDateOnly)
    .withMessage("to must be a valid date in YYYY-MM-DD format."),
  query("trendBy")
    .optional()
    .isIn(trendTypes)
    .withMessage("trendBy must be month or week."),
  query("recentLimit")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("recentLimit must be between 1 and 20.")
    .toInt(),
  validate,
];

module.exports = {
  idParamValidator,
  registerValidator,
  loginValidator,
  userListValidator,
  createUserValidator,
  updateUserValidator,
  createRecordValidator,
  updateRecordValidator,
  recordListValidator,
  dashboardQueryValidator,
};
