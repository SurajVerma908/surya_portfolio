const express = require("express");
const db = require("../database/database");

const router = express.Router();

router.get("/", (req, res) => {
  try {
    const profile = db
      .prepare("SELECT * FROM profile ORDER BY id DESC LIMIT 1")
      .get();

    const skills = db
      .prepare("SELECT * FROM skills ORDER BY id DESC")
      .all();

    const education = db
      .prepare("SELECT * FROM education ORDER BY id DESC")
      .all();

    const experience = db
      .prepare("SELECT * FROM experience ORDER BY id DESC")
      .all();

    const projects = db
      .prepare("SELECT * FROM projects ORDER BY id DESC")
      .all();

    const services = db
      .prepare("SELECT * FROM services ORDER BY id DESC")
      .all();

    const socialLinks = db
      .prepare("SELECT * FROM social_links ORDER BY id DESC")
      .all();

    res.json({
      success: true,
      data: {
        profile: profile || null,
        skills,
        education,
        experience,
        projects,
        services,
        socialLinks,
      },
    });
  } catch (error) {
    console.error("Portfolio API error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load portfolio data",
    });
  }
});

module.exports = router;