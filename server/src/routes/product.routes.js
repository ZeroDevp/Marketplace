const express = require("express");

const router = express.Router();

const {
  getProducts,
  createProduct,
} = require("../controller/product.controller");

// GET /api/products
router.get("/", getProducts);

// POST /api/products
// router.post("/", createProduct);

module.exports = router;
