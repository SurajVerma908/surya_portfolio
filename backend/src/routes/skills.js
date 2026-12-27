const express = require("express");
const db = require("../database/database");
const auth = require("../middleware/auth");

const router = express.Router();

// GET all skills
router.get("/", (req, res) => {
  try {
    const skills = db
      .prepare("SELECT * FROM skills ORDER BY id DESC")
      .all();

    res.json({
      success: true,
      data: skills,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to load skills",
    });
  }
});

// GET single skill
router.get("/:id", (req, res) => {
  try {
    const skill = db
      .prepare("SELECT * FROM skills WHERE id = ?")
      .get(req.params.id);

    if (!skill) {
      return res.status(404).json({
        success: false,
        message: "Skill not found",
      });
    }

    res.json({
      success: true,
      data: skill,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to load skill",
    });
  }
});

// ADD skill
router.post("/", auth, (req, res) => {
  try {
    const {
      name,
      category,
      level,
      icon,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Skill name is required",
      });
    }

    const skillLevel = Math.min(
      100,
      Math.max(0, Number(level) || 0)
    );

    const result = db
      .prepare(`
        INSERT INTO skills
        (name, category, level, icon)
        VALUES (?, ?, ?, ?)
      `)
      .run(
        name.trim(),
        category || "",
        skillLevel,
        icon || ""
      );

    res.json({
      success: true,
      message: "Skill added successfully",
      id: result.lastInsertRowid,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to add skill",
    });
  }
});

// UPDATE skill
router.put("/:id", auth, (req, res) => {
  try {
    const {
      name,
      category,
      level,
      icon,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Skill name is required",
      });
    }

    const skillLevel = Math.min(
      100,
      Math.max(0, Number(level) || 0)
    );

    const result = db
      .prepare(`
        UPDATE skills
        SET
          name = ?,
          category = ?,
          level = ?,
          icon = ?
        WHERE id = ?
      `)
      .run(
        name.trim(),
        category || "",
        skillLevel,
        icon || "",
        req.params.id
      );

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: "Skill not found",
      });
    }

    res.json({
      success: true,
      message: "Skill updated successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to update skill",
    });
  }
});

// DELETE skill
router.delete("/:id", auth, (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM skills WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: "Skill not found",
      });
    }

    res.json({
      success: true,
      message: "Skill deleted successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to delete skill",
    });
  }
});

module.exports = router;