require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../src/config/database");
const User = require("../src/models/User");

const seedAdmin = async () => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    // 1. Kiểm tra biến môi trường
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error(
        "Thiếu ADMIN_NAME, ADMIN_EMAIL hoặc ADMIN_PASSWORD trong .env",
      );
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error("Mật khẩu Admin phải có ít nhất 12 ký tự.");
    }

    if (Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72) {
      throw new Error("Mật khẩu vượt quá giới hạn 72 bytes của bcrypt.");
    }

    // 2. Kết nối MongoDB
    await connectDB();

    // Tạo collection và các index được khai báo trong Schema
    await User.init();

    // 3. Kiểm tra email đã tồn tại chưa
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log("Tài khoản Admin này đã tồn tại.");
      } else {
        console.log("Email này đã được sử dụng bởi một tài khoản khác.");
        console.log("Không tự động nâng quyền tài khoản đó lên Admin.");
      }

      return;
    }

    // 4. Hash mật khẩu vì User Model chưa có pre-save hook
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    // 5. Tạo tài khoản Admin
    await User.create({
      fullName: ADMIN_NAME.trim(),
      email,
      password: hashedPassword,
      role: "admin",
      status: "active",
    });

    console.log("Tạo tài khoản Admin thành công!");
    console.log(`Email: ${email}`);
    console.log("Mật khẩu: Không hiển thị vì lý do bảo mật.");
  } catch (error) {
    if (error.code === 11000) {
      console.error(
        "Email đã tồn tại. Không thể tạo tài khoản Admin trùng email.",
      );
    } else {
      console.error("Admin Seed Error:", error.message);
    }

    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedAdmin();
