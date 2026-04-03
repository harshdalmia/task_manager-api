const RecordService = require("../services/recordService");
const { sendSuccess } = require("../utils/response");

const RecordController = {
  index(req, res, next) {
    try {
      const result = RecordService.listRecords(req.query);
      return sendSuccess(res, result, 200, "Financial records fetched successfully.");
    } catch (err) {
      next(err);
    }
  },

  show(req, res, next) {
    try {
      const record = RecordService.getRecord(req.params.id);
      return sendSuccess(res, { record }, 200, "Financial record fetched successfully.");
    } catch (err) {
      next(err);
    }
  },

  create(req, res, next) {
    try {
      const record = RecordService.createRecord(req.body, req.user);
      return sendSuccess(res, { record }, 201, "Financial record created successfully.");
    } catch (err) {
      next(err);
    }
  },

  update(req, res, next) {
    try {
      const record = RecordService.updateRecord(req.params.id, req.body, req.user);
      return sendSuccess(res, { record }, 200, "Financial record updated successfully.");
    } catch (err) {
      next(err);
    }
  },

  destroy(req, res, next) {
    try {
      const result = RecordService.deleteRecord(req.params.id);
      return sendSuccess(res, result, 200, "Financial record deleted successfully.");
    } catch (err) {
      next(err);
    }
  },
};

module.exports = RecordController;
