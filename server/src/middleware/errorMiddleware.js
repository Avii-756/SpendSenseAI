export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: `Route not found: ${req.method} ${req.originalUrl}`
    }
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const statusCode = error.statusCode || 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === "production"
      ? "Something went wrong on the server."
      : error.message || "Internal server error.";

  if (process.env.NODE_ENV !== "production") console.error(error);

  res.status(statusCode).json({
    success: false,
    error: { code: error.code || "INTERNAL_SERVER_ERROR", message }
  });
}
