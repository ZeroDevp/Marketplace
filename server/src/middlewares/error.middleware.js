const errorMiddleware = (err, req, res, next) => {
  // Nếu response đã được gửi, chuyển lỗi cho Express xử lý tiếp.
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal Server Error";

  // Mongoose Validation Error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
  }

  // Mongoose Cast Error
  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier";
  }

  // MongoDB Duplicate Key Error
  if (err.code === 11000) {
    statusCode = 409;
    message = "Resource already exists";
  }

  // Zod Validation Error
  if (err.name === "ZodError") {
    statusCode = 400;
    message = "Invalid request data";
  }

  // Không tiết lộ thông tin lỗi nội bộ cho Client.
  if (statusCode >= 500) {
    message = "Internal Server Error";

    console.error("[SERVER ERROR]", err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorMiddleware;
