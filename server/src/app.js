const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");

const productRoutes = require("./routes/product.routes");
const authRoutes = require("./modules/auth/auth.route");
const userRoutes = require("./modules/users/user.route");

const errorMiddleware = require("./middlewares/error.middleware");

const app = express();

app.disable("x-powered-by");

// Middleware
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Marketplace API is running",
    database: "connected",
  });
});

// Product API
app.use("/api/products", productRoutes);

// Auth API
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth", authRoutes);

// User API
app.use("/api/users", userRoutes);

//404 handler
app.use((req, res, next) => {
  const error = new Error("Route not found");
  error.statusCode = 404;

  next(error);
});

app.use(errorMiddleware);

module.exports = app;
