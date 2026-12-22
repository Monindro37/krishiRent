const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const router = express.Router();

router.get("/signup", (req, res) => res.render("signup", { error: null }));
router.get("/login", (req, res) => res.render("login", { error: null }));

router.post("/signup", async (req, res) => {
  try {
    const { name, phone, role } = req.body;
    const password = String(req.body.password);
    if (password.length < 8) {
      return res.render("signup", {
        error: "Password needs 8 or more characters",
      });
    }
    const hash = await bcrypt.hash(password, 10); // never store the real password
    await User.create({ name, phone, role, password: hash });
    res.redirect("/login");
  } catch (err) {
    const error =
      err.code === 11000
        ? "Phone already registered"
        : "Please check your details";
    res.render("signup", { error });
  }
});

router.post("/login", async (req, res, next) => {
  const user = await User.findOne({ phone: String(req.body.phone) });
  const ok =
    user && (await bcrypt.compare(String(req.body.password), user.password));
  if (!ok) return res.render("login", { error: "Wrong phone or password" });

  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.user = {
      id: user._id.toString(),
      name: user.name,
      role: user.role,
    };
    res.redirect("/machines");
  });
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

module.exports = router;
