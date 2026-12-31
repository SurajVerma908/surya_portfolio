const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config");
const db = require("../database/database");

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  const token = parts[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
    if (!decoded || !Number.isSafeInteger(decoded.id) || decoded.id < 1) {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
    const admin = db.prepare("SELECT token_version FROM admins WHERE id = ?").get(decoded.id);
    if (!admin || Number(decoded.tokenVersion || 0) !== Number(admin.token_version || 0)) {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    req.admin = decoded;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
}

module.exports = authenticateToken;
