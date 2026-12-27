const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { timingSafeEqual } = require("crypto");
const db = require("../database/database");
const { JWT_SECRET } = require("../config");
const authenticateToken = require("../middleware/auth");

const router = express.Router();


// CREATE FIRST ADMIN
router.post("/setup", async (req, res) => {
  try {
    const { name, password, setupToken } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const configuredToken = process.env.ADMIN_SETUP_TOKEN || "";
    if (configuredToken.length < 32) {
      return res.status(503).json({ success: false, message: "Initial admin setup is disabled until ADMIN_SETUP_TOKEN is configured in the backend .env file." });
    }
    const suppliedToken = Buffer.from(typeof setupToken === "string" ? setupToken : "");
    const expectedToken = Buffer.from(configuredToken);
    if (suppliedToken.length !== expectedToken.length || !timingSafeEqual(suppliedToken, expectedToken)) {
      return res.status(401).json({ success: false, message: "The setup key is incorrect." });
    }

    if (typeof name !== "string" || !name.trim() || name.length > 120 || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Enter a name, valid email and password."
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: "Password must be between 8 and 128 characters." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const result = db.transaction(() => {
      const adminCount = db.prepare("SELECT COUNT(*) AS count FROM admins").get().count;
      if (adminCount > 0) return null;
      return db.prepare("INSERT INTO admins (name, email, password) VALUES (?, ?, ?)").run(name.trim(), email, hashedPassword);
    })();

    if (!result) {
      return res.status(403).json({ success: false, message: "Initial admin setup is already complete." });
    }

    res.json({
      success: true,
      message: "Admin created successfully",
      adminId: result.lastInsertRowid
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});


// ADMIN LOGIN
router.post("/login", async (req, res) => {
  try {
    const { password } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";

    if (!email || typeof password !== "string" || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const admin = db
      .prepare("SELECT * FROM admins WHERE email = ?")
      .get(email);

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      admin.password
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        tokenVersion: admin.token_version || 0,
      },
      JWT_SECRET,
      {
        expiresIn: "7d"
      }
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

router.get("/account", authenticateToken, (req, res) => {
  const admin = db.prepare("SELECT id, name, email, role FROM admins WHERE id = ?").get(req.admin.id);
  if (!admin) return res.status(404).json({ success: false, message: "Admin account not found." });
  return res.json({ success: true, admin });
});

router.put("/account", authenticateToken, async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid admin email address." });
    }
    if (!currentPassword) {
      return res.status(400).json({ success: false, message: "Enter your current password to save account changes." });
    }
    if (newPassword && newPassword.length < 12) {
      return res.status(400).json({ success: false, message: "Your new password must be at least 12 characters long." });
    }
    if (newPassword.length > 128) {
      return res.status(400).json({ success: false, message: "Your new password must be 128 characters or fewer." });
    }

    const admin = db.prepare("SELECT id, name, email, password, role FROM admins WHERE id = ?").get(req.admin.id);
    if (!admin) return res.status(404).json({ success: false, message: "Admin account not found." });

    const validPassword = await bcrypt.compare(currentPassword, admin.password);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: "Your current password is incorrect." });
    }

    const otherAdmin = db.prepare("SELECT id FROM admins WHERE email = ? AND id != ?").get(email, admin.id);
    if (otherAdmin) {
      return res.status(409).json({ success: false, message: "That email is already used by another admin." });
    }

    const passwordHash = newPassword ? await bcrypt.hash(newPassword, 12) : admin.password;
    if (newPassword) {
      db.prepare("UPDATE admins SET email = ?, password = ?, token_version = token_version + 1 WHERE id = ?").run(email, passwordHash, admin.id);
    } else {
      db.prepare("UPDATE admins SET email = ? WHERE id = ?").run(email, admin.id);
    }

    const updatedAdmin = { id: admin.id, name: admin.name, email, role: admin.role };
    const tokenVersion = db.prepare("SELECT token_version FROM admins WHERE id = ?").get(admin.id).token_version;
    const token = jwt.sign({ id: updatedAdmin.id, email, role: updatedAdmin.role, tokenVersion }, JWT_SECRET, { expiresIn: "7d" });
    return res.json({ success: true, message: newPassword ? "Admin email and password updated." : "Admin email updated.", admin: updatedAdmin, token });
  } catch (error) {
    console.error("UPDATE ADMIN ACCOUNT ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to update the admin account." });
  }
});

router.post("/password-reset", async (req, res) => {
  try {
    const resetToken = typeof req.body.resetToken === "string" ? req.body.resetToken : "";
    const configuredToken = process.env.ADMIN_RESET_TOKEN || "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";

    if (configuredToken.length < 32) {
      return res.status(503).json({ success: false, message: "Password recovery needs an ADMIN_RESET_TOKEN with at least 32 characters in the backend .env file." });
    }
    const supplied = Buffer.from(resetToken);
    const expected = Buffer.from(configuredToken);
    const tokenIsValid = supplied.length === expected.length && timingSafeEqual(supplied, expected);
    if (!tokenIsValid) {
      return res.status(401).json({ success: false, message: "The recovery key is incorrect." });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid admin email address." });
    }
    if (newPassword.length < 12 || newPassword.length > 128) {
      return res.status(400).json({ success: false, message: "New password must be between 12 and 128 characters." });
    }

    const admin = db.prepare("SELECT id FROM admins WHERE email = ?").get(email);
    if (!admin) return res.status(404).json({ success: false, message: "No admin account was found for that email." });

    const passwordHash = await bcrypt.hash(newPassword, 12);
    db.prepare("UPDATE admins SET password = ?, token_version = token_version + 1 WHERE id = ?").run(passwordHash, admin.id);
    return res.json({ success: true, message: "Password reset. You can now sign in with your new password." });
  } catch (error) {
    console.error("ADMIN PASSWORD RESET ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to reset the admin password." });
  }
});

module.exports = router;
