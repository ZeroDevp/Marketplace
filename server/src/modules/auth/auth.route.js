const express = require("express");
const controller = require("./auth.controller");

const router = express.Router();

const checkOrigin = require("../../middlewares/origin.middleware");

router.post("/register", checkOrigin, controller.register);
router.post("/login", checkOrigin, controller.login);
router.post("/refresh", checkOrigin, controller.refresh);
router.post("/logout", checkOrigin, controller.logout);

module.exports = router;
