const express = require("express");
const router = express.Router();

const authenticate = require("../../middlewares/auth.middleware");
const authorize = require("../../middlewares/role.middleware");

router.get("/me", authenticate, (req, res) => {
  res.json({
    success: true,
    message: "Authenticated successfully",
    data: req.user,
  });
});

router.get("/admin", authenticate, authorize("admin"), (req, res) => {
  res.json({
    success: true,
    message: "Welcome Admin",
  });
});

router.get("/seller", authenticate, authorize("seller"), (req, res) => {
  res.json({
    success: true,
    message: "Welcome Seller",
  });
});

router.get("/customer", authenticate, authorize("customer"), (req, res) => {
  res.json({
    success: true,
    message: "Welcome Customer",
  });
});

module.exports = router;
