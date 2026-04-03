const RecordModel = require("../models/recordModel");
const { centsToAmount, mapRecords } = require("../utils/finance");
const { assertDateRange } = require("../utils/ranges");

const DashboardService = {
  getSummary({ from, to, trendBy = "month", recentLimit = 5 } = {}) {
    assertDateRange(from, to);

    const totals = RecordModel.getSummaryTotals({ from, to });
    const categoryTotals = RecordModel.getCategoryBreakdown({ from, to });
    const trends = RecordModel.getTrends({ from, to, trendBy });
    const recentActivity = RecordModel.getRecentActivity({
      from,
      to,
      limit: recentLimit,
    });

    return {
      filters: {
        from: from || null,
        to: to || null,
        trendBy,
        recentLimit,
      },
      totals: {
        totalIncome: centsToAmount(totals.income_cents),
        totalExpenses: centsToAmount(totals.expense_cents),
        netBalance: centsToAmount(
          Number(totals.income_cents) - Number(totals.expense_cents)
        ),
        recordCount: totals.record_count,
      },
      categoryTotals: categoryTotals.map((row) => ({
        category: row.category,
        totalIncome: centsToAmount(row.income_cents),
        totalExpenses: centsToAmount(row.expense_cents),
        netBalance: centsToAmount(
          Number(row.income_cents) - Number(row.expense_cents)
        ),
        recordCount: row.record_count,
      })),
      trends: trends.map((row) => ({
        period: row.period,
        totalIncome: centsToAmount(row.income_cents),
        totalExpenses: centsToAmount(row.expense_cents),
        netBalance: centsToAmount(
          Number(row.income_cents) - Number(row.expense_cents)
        ),
        recordCount: row.record_count,
      })),
      recentActivity: mapRecords(recentActivity),
    };
  },
};

module.exports = DashboardService;
