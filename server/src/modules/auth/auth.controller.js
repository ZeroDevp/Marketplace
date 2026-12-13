const authService = require("./auth.service");

const { registerSchema, loginSchema } = require("./auth.validation");

const {
  refreshCookieOptions,
  clearRefreshCookieOptions,
} = require("../../utils/cookie");

const register = async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);

    const user = await authService.register(data);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      data: user,
    });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({
        success: false,
        message: "Invalid input",
        errors: error.issues,
      });
    }

    if (error.message === "EMAIL_EXISTS") {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    const result = await authService.login(data);

    res.cookie("refreshToken", result.refreshToken, refreshCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({
        success: false,
        message: "Invalid input",
      });
    }

    if (error.message === "INVALID_CREDENTIALS") {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (error.message === "ACCOUNT_BLOCKED") {
      return res.status(403).json({
        success: false,
        message: "Account is blocked",
      });
    }

    return next(error);
  }
};

const refresh = async (req, res, next) => {
  try {
    const result = await authService.refresh(req.cookies?.refreshToken);

    res.cookie("refreshToken", result.refreshToken, refreshCookieOptions());

    return res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    if (
      error.message === "INVALID_REFRESH_TOKEN" ||
      error.message === "REFRESH_TOKEN_REUSE"
    ) {
      res.clearCookie("refreshToken", clearRefreshCookieOptions());

      return res.status(401).json({
        success: false,
        message: "Refresh session expired or invalid",
      });
    }

    if (error.message === "ACCOUNT_BLOCKED") {
      res.clearCookie("refreshToken", clearRefreshCookieOptions());

      return res.status(403).json({
        success: false,
        message: "Account is blocked",
      });
    }

    return next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.cookies?.refreshToken);

    res.clearCookie("refreshToken", clearRefreshCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout,
};
