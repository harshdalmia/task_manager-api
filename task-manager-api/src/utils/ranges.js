function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function assertDateRange(from, to) {
  if (from && to && from > to) {
    throw badRequest("'from' cannot be later than 'to'.");
  }
}

function assertAmountRange(minAmount, maxAmount) {
  if (
    minAmount !== undefined &&
    minAmount !== null &&
    maxAmount !== undefined &&
    maxAmount !== null &&
    minAmount > maxAmount
  ) {
    throw badRequest("minAmount cannot be greater than maxAmount.");
  }
}

module.exports = {
  badRequest,
  assertDateRange,
  assertAmountRange,
};
