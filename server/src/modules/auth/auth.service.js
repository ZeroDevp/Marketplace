const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const User = require("../../models/User");
const RefreshSession = require("../../models/RefreshSession");

const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyAccessToken,
} = require("../../utils/token");

const createSession = async (user) => {
  const refreshToken = generateRefreshToken();

  await RefreshSession.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return {
    accessToken: generateAccessToken(user),
    refreshToken,
  };
};

const register = async ({ fullName, email, password }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error("EMAIL_EXISTS");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    fullName,
    email,
    password: hashedPassword,
    role: "customer",
    status: "active",
  });

  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new Error("INVALID_CREDENTIALS");
  }

  if (user.status !== "active") {
    throw new Error("ACCOUNT_BLOCKED");
  }

  const tokens = await createSession(user);

  return {
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    },
    ...tokens,
  };
};

const refresh = async (token) => {
  if (!token) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const oldTokenHash = hashToken(token);

  // Tạo token mới trước transaction.
  // Nếu transaction phải retry, vẫn sử dụng cùng token này.
  const newRefreshToken = generateRefreshToken();
  const newTokenHash = hashToken(newRefreshToken);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const dbSession = await mongoose.startSession();

  let outcome = null;

  try {
    await dbSession.withTransaction(
      async () => {
        // Đặt lại outcome nếu transaction callback được retry.
        outcome = null;

        // Tìm cả session đã thu hồi để phát hiện token reuse.
        const oldSession = await RefreshSession.findOne({
          tokenHash: oldTokenHash,
        }).session(dbSession);

        if (!oldSession) {
          outcome = {
            type: "INVALID_REFRESH_TOKEN",
          };
          return;
        }

        // Token cũ đã bị sử dụng hoặc thu hồi trước đó.
        if (oldSession.revokedAt) {
          await RefreshSession.updateMany(
            {
              userId: oldSession.userId,
              revokedAt: null,
            },
            {
              $set: {
                revokedAt: now,
              },
            },
            {
              session: dbSession,
            },
          );

          outcome = {
            type: "REFRESH_TOKEN_REUSE",
          };
          return;
        }

        // Token đã hết hạn.
        if (oldSession.expiresAt <= now) {
          await RefreshSession.updateOne(
            {
              _id: oldSession._id,
              revokedAt: null,
            },
            {
              $set: {
                revokedAt: now,
              },
            },
            {
              session: dbSession,
            },
          );

          outcome = {
            type: "INVALID_REFRESH_TOKEN",
          };
          return;
        }

        const user = await User.findById(oldSession.userId).session(dbSession);

        // Tài khoản không còn hợp lệ.
        if (!user || user.status !== "active") {
          await RefreshSession.updateMany(
            {
              userId: oldSession.userId,
              revokedAt: null,
            },
            {
              $set: {
                revokedAt: now,
              },
            },
            {
              session: dbSession,
            },
          );

          outcome = {
            type: "ACCOUNT_BLOCKED",
          };
          return;
        }

        // Thu hồi token cũ bằng thao tác có điều kiện.
        const revokeResult = await RefreshSession.updateOne(
          {
            _id: oldSession._id,
            revokedAt: null,
            expiresAt: { $gt: now },
          },
          {
            $set: {
              revokedAt: now,
            },
          },
          {
            session: dbSession,
          },
        );

        if (revokeResult.modifiedCount !== 1) {
          // Không thể thu hồi token cũ:
          // xử lý như một trường hợp token bị sử dụng lại.
          await RefreshSession.updateMany(
            {
              userId: oldSession.userId,
              revokedAt: null,
            },
            {
              $set: {
                revokedAt: now,
              },
            },
            {
              session: dbSession,
            },
          );

          outcome = {
            type: "REFRESH_TOKEN_REUSE",
          };
          return;
        }

        // Tạo Refresh Session mới trong cùng transaction.
        await RefreshSession.create(
          [
            {
              userId: user._id,
              tokenHash: newTokenHash,
              expiresAt,
            },
          ],
          {
            session: dbSession,
          },
        );

        outcome = {
          type: "SUCCESS",
          user,
        };
      },
      {
        readPreference: "primary",
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      },
    );

    // Chỉ trả token sau khi transaction đã commit.
    if (!outcome || outcome.type !== "SUCCESS") {
      throw new Error(outcome?.type || "INVALID_REFRESH_TOKEN");
    }

    return {
      accessToken: generateAccessToken(outcome.user),
      refreshToken: newRefreshToken,
    };
  } finally {
    await dbSession.endSession();
  }
};

const logout = async (token) => {
  if (!token) return;

  await RefreshSession.updateOne(
    {
      tokenHash: hashToken(token),
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    },
  );
};

module.exports = {
  register,
  login,
  refresh,
  logout,
};
