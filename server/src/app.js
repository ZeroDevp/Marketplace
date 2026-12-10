const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const productRoutes = require("./routes/product.routes");

const app = express();

// Middleware
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Marketplace API is running",
    database: "connected",
  });
});

// Product API
app.use("/api/products", productRoutes);

module.exports = app;
