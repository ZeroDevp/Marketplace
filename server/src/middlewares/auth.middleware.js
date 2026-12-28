const User = require("../models/User");
const { verifyAccessToken } = require("../utils/token");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Kiểm tra Authorization Header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access token is required",
      });
    }

    // Xác minh Access Token
    let decoded;

    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired access token",
      });
    }

    // Kiểm tra User trong Database
    const user = await User.findById(decoded.sub);

    if (!user || user.status !== "active") {
      return res.status(401).json({
        success: false,
        message: "Account unavailable",
      });
    }

    // Luôn lấy thông tin Role mới nhất từ Database
    req.user = {
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (error) {
    // Chuyển lỗi hệ thống cho Error Middleware xử lý
    return next(error);
  }
};

module.exports = authenticate;
