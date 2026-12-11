const express = require("express");
const crypto = require("crypto");
const { readJson, writeJson } = require("../utils/jsonStore");
const { authenticateToken } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/role.middleware");

const router = express.Router();

// Ашық маршрут: барлық пайдаланушы ресурстар тізімін көре алады.
router.get("/resources", async (_req, res, next) => {
  try {
    const resources = await readJson("resources.json", []);
    res.json({ success: true, data: { resources } });
  } catch (error) { next(error); }
});

// Әкімшілік CRUD маршруттары: тек admin.
router.post("/resources", authenticateToken, authorizeRoles("admin"), async (req, res, next) => {
  try {
    const { title, description, category } = req.body || {};
    if (![title, description].every((v) => typeof v === "string" && v.trim())) {
      return res.status(400).json({ success: false, message: "title және description міндетті." });
    }
    const resources = await readJson("resources.json", []);
    const resource = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      category: typeof category === "string" && category.trim() ? category.trim() : "Жалпы",
      createdAt: new Date().toISOString(),
      createdBy: req.user.id
    };
    resources.unshift(resource);
    await writeJson("resources.json", resources);
    res.status(201).json({ success: true, message: "Ресурс қосылды.", data: { resource } });
  } catch (error) { next(error); }
});

router.put("/resources/:id", authenticateToken, authorizeRoles("admin"), async (req, res, next) => {
  try {
    const resources = await readJson("resources.json", []);
    const index = resources.findIndex((r) => r.id === req.params.id);
    if (index === -1) return res.status(404).json({ success: false, message: "Ресурс табылмады." });
    const { title, description, category } = req.body || {};
    if (title !== undefined && (typeof title !== "string" || !title.trim())) {
      return res.status(400).json({ success: false, message: "title бос болмауы керек." });
    }
    if (description !== undefined && (typeof description !== "string" || !description.trim())) {
      return res.status(400).json({ success: false, message: "description бос болмауы керек." });
    }
    resources[index] = {
      ...resources[index],
      ...(title !== undefined ? { title: title.trim() } : {}),
      ...(description !== undefined ? { description: description.trim() } : {}),
      ...(category !== undefined ? { category: String(category).trim() || "Жалпы" } : {}),
      updatedAt: new Date().toISOString()
    };
    await writeJson("resources.json", resources);
    res.json({ success: true, message: "Ресурс жаңартылды.", data: { resource: resources[index] } });
  } catch (error) { next(error); }
});

router.delete("/resources/:id", authenticateToken, authorizeRoles("admin"), async (req, res, next) => {
  try {
    const resources = await readJson("resources.json", []);
    const filtered = resources.filter((r) => r.id !== req.params.id);
    if (filtered.length === resources.length) return res.status(404).json({ success: false, message: "Ресурс табылмады." });
    await writeJson("resources.json", filtered);
    res.json({ success: true, message: "Ресурс жойылды." });
  } catch (error) { next(error); }
});

module.exports = router;
