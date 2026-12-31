const express = require("express");
const db = require("../database/database");
const auth = require("../middleware/auth");
const rateLimit = require("../middleware/rateLimit");
const nodemailer = require("nodemailer");

const router = express.Router();

// Public contact form
router.post("/", rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: "Too many messages were submitted. Please try again later." }), (req, res) => {
  const {
    name,
    email,
    phone,
    subject,
    message,
  } = req.body && typeof req.body === "object" ? req.body : {};

  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanMessage = typeof message === "string" ? message.trim() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim() : "";
  const cleanSubject = typeof subject === "string" ? subject.trim() : "";
  if (!cleanName || cleanName.length > 120 || !/^\S+@\S+\.\S+$/.test(cleanEmail) || cleanEmail.length > 254 || !cleanMessage || cleanMessage.length > 10000 || cleanPhone.length > 40 || cleanSubject.length > 200) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid name and email, and a message of 10,000 characters or fewer.",
    });
  }

  const result = db
    .prepare(`
      INSERT INTO messages
      (name, email, phone, subject, message, status, read_at)
      VALUES (?, ?, ?, ?, ?, 'unread', NULL)
    `)
    .run(
      cleanName,
      cleanEmail,
      cleanPhone,
      cleanSubject,
      cleanMessage
    );

  res.json({
    success: true,
    message: "Your message has been sent successfully",
    id: result.lastInsertRowid,
  });
});

// Admin: get messages
router.get("/", auth, (req, res) => {
  const messages = db
    .prepare(`
      SELECT *
      FROM messages
      ORDER BY created_at DESC
    `)
    .all();

  res.json({
    success: true,
    data: messages,
  });
});

// Admin: mark message as read
router.put("/:id/read", auth, (req, res) => {
  const update = db.prepare(`
    UPDATE messages
    SET status = 'read', read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
    WHERE id = ?
  `).run(req.params.id);

  if (!update.changes) {
    return res.status(404).json({ success: false, message: "Message not found" });
  }
  const message = db.prepare("SELECT status, read_at FROM messages WHERE id = ?").get(req.params.id);

  res.json({
    success: true,
    message: "Message marked as read",
    status: message.status,
    readAt: message.read_at,
    data: message,
  });
});

// Admin: send a reply to a message sender through the configured Gmail account
router.post("/:id/reply", auth, rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: "Too many replies were sent. Please try again later." }), async (req, res) => {
  const reply = typeof req.body?.reply === "string" ? req.body.reply.trim() : "";
  if (!reply) {
    return res.status(400).json({ success: false, message: "Write a reply before sending." });
  }
  if (reply.length > 10000) {
    return res.status(400).json({ success: false, message: "Replies must be 10,000 characters or fewer." });
  }

  const message = db.prepare("SELECT id, email, subject FROM messages WHERE id = ?").get(req.params.id);
  if (!message) {
    return res.status(404).json({ success: false, message: "Message not found." });
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
  if (!gmailUser || !gmailAppPassword) {
    const missingSettings = [
      !gmailUser && "GMAIL_USER",
      !gmailAppPassword && "GMAIL_APP_PASSWORD",
    ].filter(Boolean);
    return res.status(503).json({ success: false, message: `Gmail sending is not configured. Add ${missingSettings.join(" and ")} to the backend .env file, then restart the backend.` });
  }
  if (!/^\S+@\S+\.\S+$/.test(gmailUser) || gmailAppPassword.replace(/\s/g, "").length !== 16) {
    return res.status(503).json({ success: false, message: "Gmail settings are invalid. Use a valid Gmail address and a 16-character Google app password in backend/.env, then restart the backend." });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: gmailUser, pass: gmailAppPassword.replace(/\s/g, "") },
    });
    const safeSubject = (message.subject || "Your message").replace(/[\r\n]+/g, " ").trim();
    await transporter.sendMail({
      from: gmailUser,
      to: message.email,
      replyTo: gmailUser,
      subject: `Re: ${safeSubject}`,
      text: reply,
    });

    return res.json({ success: true, message: "Reply email sent." });
  } catch (error) {
    console.error("Gmail reply send failed:", error.message);
    return res.status(502).json({ success: false, message: "Gmail could not send the reply. Check the Gmail address and app password in the backend .env file." });
  }
});

// Admin: delete message
router.delete("/:id", auth, (req, res) => {
  db.prepare(`
    DELETE FROM messages
    WHERE id = ?
  `).run(req.params.id);

  res.json({
    success: true,
    message: "Message deleted",
  });
});

module.exports = router;
