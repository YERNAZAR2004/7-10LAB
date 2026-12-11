require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const authRoutes = require("./src/routes/auth.routes");
const resourceRoutes = require("./src/routes/resource.routes");
const { authenticateToken } = require("./src/middleware/auth.middleware");
const { authorizeRoles } = require("./src/middleware/role.middleware");
const { readJson } = require("./src/utils/jsonStore");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("Қате: .env файлындағы JWT_SECRET кемінде 32 таңбадан тұруы керек.");
  process.exit(1);
}

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "Authentication API is running", timestamp: new Date().toISOString() });
});

app.use("/api", authRoutes);
app.use("/api", resourceRoutes);

app.get("/api/admin/stats", authenticateToken, authorizeRoles("admin"), async (_req, res, next) => {
  try {
    const users = await readJson("users.json", []);
    const resources = await readJson("resources.json", []);
    res.json({
      success: true,
      data: {
        users: users.length,
        admins: users.filter((u) => u.role === "admin").length,
        customers: users.filter((u) => u.role === "customer").length,
        resources: resources.length
      }
    });
  } catch (error) { next(error); }
});

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((req, res) => res.status(404).json({ success: false, message: "Маршрут табылмады." }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: "Серверде ішкі қате пайда болды." });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Сервер іске қосылды: http://localhost:${PORT}`);
  console.log(`📡 API тексеру:       http://localhost:${PORT}/api/health\n`);
});
