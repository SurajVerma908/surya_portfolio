const express = require("express");
const db = require("../database/database");
const auth = require("../middleware/auth");

const router = express.Router();

router.get("/stats", auth, (req, res) => {
  try {
    const projects = db
      .prepare("SELECT COUNT(*) AS count FROM projects")
      .get().count;

    const messages = db
      .prepare("SELECT COUNT(*) AS count FROM messages")
      .get().count;

    const unreadMessages = db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM messages
        WHERE status = 'unread'
      `)
      .get().count;

    const skills = db
      .prepare("SELECT COUNT(*) AS count FROM skills")
      .get().count;

    const education = db
      .prepare("SELECT COUNT(*) AS count FROM education")
      .get().count;

    const experience = db
      .prepare("SELECT COUNT(*) AS count FROM experience")
      .get().count;

    const services = db
      .prepare("SELECT COUNT(*) AS count FROM services")
      .get().count;

    const socialLinks = db
      .prepare("SELECT COUNT(*) AS count FROM social_links")
      .get().count;

    const visitors = db
      .prepare("SELECT COUNT(*) AS count FROM visitors")
      .get().count;
    const pageViews = db
      .prepare("SELECT COALESCE(SUM(visit_count), 0) AS count FROM visitors")
      .get().count;

    res.json({
      success: true,
      data: {
        projects,
        messages,
        unreadMessages,
        skills,
        education,
        experience,
        services,
        socialLinks,
        visitors,
        pageViews,
      },
    });

  } catch (error) {
    console.error("Dashboard stats error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load dashboard statistics",
    });
  }
});

module.exports = router;
