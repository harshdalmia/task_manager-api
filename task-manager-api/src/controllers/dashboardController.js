const DashboardService = require("../services/dashboardService");
const { sendSuccess } = require("../utils/response");

const DashboardController = {
  summary(req, res, next) {
    try {
      const summary = DashboardService.getSummary({
        from: req.query.from,
        to: req.query.to,
        trendBy: req.query.trendBy,
        recentLimit: Number(req.query.recentLimit) || 5,
      });

      return sendSuccess(res, summary, 200, "Dashboard summary fetched successfully.");
    } catch (err) {
      next(err);
    }
  },
};

module.exports = DashboardController;
