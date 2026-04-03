
function sendSuccess(res, data, status = 200, message = "Success") {
  return res.status(status).json({ success: true, message, data });
}


function sendError(res, status = 500, message = "An error occurred") {
  return res.status(status).json({ success: false, message });
}

module.exports = { sendSuccess, sendError };
