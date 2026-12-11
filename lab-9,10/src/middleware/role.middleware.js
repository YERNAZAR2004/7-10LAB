function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Алдымен жүйеге кіріңіз." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Бұл әрекетті орындауға рұқсатыңыз жоқ." });
    }
    next();
  };
}

module.exports = { authorizeRoles };
