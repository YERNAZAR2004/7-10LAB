require("dotenv").config();
const bcrypt = require("bcryptjs");
const { readJson, writeJson } = require("../src/utils/jsonStore");
const crypto = require("crypto");

(async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error(".env ішінде ADMIN_NAME, ADMIN_EMAIL және ADMIN_PASSWORD көрсетіңіз.");
    process.exit(1);
  }
  if (ADMIN_PASSWORD.length < 8) {
    console.error("ADMIN_PASSWORD кемінде 8 таңба болуы керек.");
    process.exit(1);
  }
  const users = await readJson("users.json", []);
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = users.find((u) => u.email === email);
  if (existing) {
    console.log("Бұл email тіркелген. Қолданыстағы пайдаланушының рөлі өзгертілмеді.");
    process.exit(0);
  }
  users.push({
    id: crypto.randomUUID(),
    name: ADMIN_NAME.trim(),
    email,
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
    role: "admin",
    createdAt: new Date().toISOString()
  });
  await writeJson("users.json", users);
  console.log(`Admin дайын: ${email}`);
})();
