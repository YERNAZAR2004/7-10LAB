const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ success: false, message: "Қолжетімділік токені берілмеген. Bearer токенін жіберіңіз." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role
    };
    next();
  } catch (_error) {
    return res.status(401).json({ success: false, message: "JWT токені жарамсыз немесе мерзімі аяқталған." });
  }
}

module.exports = { authenticateToken };
