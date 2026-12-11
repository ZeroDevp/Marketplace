const normalizeOrigin = (url) => (url ? url.replace(/\/+$/, "") : "");

const allowedOrigin = normalizeOrigin(process.env.CLIENT_URL);

const checkOrigin = (req, res, next) => {
  const origin = normalizeOrigin(req.get("Origin"));

  // Cho phép request không có Origin (như Postman, curl, server-to-server)
  // Nếu muốn chặn luôn khi thiếu Origin thì bỏ dòng này đi
  if (!origin) {
    return next();
  }

  if (!allowedOrigin || origin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Invalid request origin",
    });
  }

  next();
};

module.exports = checkOrigin;
