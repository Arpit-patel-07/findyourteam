// src/middleware/errorMiddleware.js

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, next) {
  console.error(err);

  // If we threw an error with a custom statusCode (like 400, 401, 403, 404, 409)
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Duplicate email or unique column in MySQL
  if (err.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({
      success: false,
      message: "An account or record with this value already exists",
    });
  }

  // Model validation failed in Sequelize
  if (err.name === "SequelizeValidationError") {
    const messages = err.errors.map((e) => e.message).join(", ");
    return res.status(400).json({
      success: false,
      message: messages,
    });
  }

  // Fallback for any unexpected error
  return res.status(500).json({
    success: false,
    message: err.message || "Something went wrong on the server",
  });
}
