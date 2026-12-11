const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { readJson, writeJson } = require("../utils/jsonStore");
const { authenticateToken } = require("../middleware/auth.middleware");

const router = express.Router();

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (![name, email, password].every((v) => typeof v === "string" && v.trim())) {
      return res.status(400).json({ success: false, message: "name, email және password өрістерін толық толтырыңыз." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Email форматы дұрыс емес." });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Құпиясөз кемінде 8 таңбадан тұруы керек." });
    }
    const users = await readJson("users.json", []);
    if (users.some((u) => u.email === normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Бұл email бұрын тіркелген." });
    }

    // Клиент жіберген role әдейі қабылданбайды: ашық тіркелгендердің барлығы customer.
    const user = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      role: "customer",
      createdAt: new Date().toISOString()
    };
    users.push(user);
    await writeJson("users.json", users);
    return res.status(201).json({ success: true, message: "Тіркелу сәтті аяқталды.", data: { user: publicUser(user) } });
  } catch (error) { next(error); }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ success: false, message: "Email және password міндетті." });
    }
    const users = await readJson("users.json", []);
    const user = users.find((u) => u.email === email.trim().toLowerCase());
    const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !passwordOk) {
      return res.status(401).json({ success: false, message: "Email немесе құпиясөз қате." });
    }
    const token = jwt.sign(
      { name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { subject: user.id, expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
    );
    return res.json({ success: true, message: "Жүйеге сәтті кірдіңіз.", data: { token, tokenType: "Bearer", expiresIn: process.env.JWT_EXPIRES_IN || "2h", user: publicUser(user) } });
  } catch (error) { next(error); }
});

router.get("/profile", authenticateToken, async (req, res, next) => {
  try {
    const users = await readJson("users.json", []);
    const user = users.find((u) => u.id === req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "Пайдаланушы табылмады." });
    res.json({ success: true, data: { user: publicUser(user) } });
  } catch (error) { next(error); }
});

module.exports = router;
