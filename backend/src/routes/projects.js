const express = require("express");
const db = require("../database/database");
const auth = require("../middleware/auth");

const router = express.Router();

// Get all projects
router.get("/", (req, res) => {
  const projects = db
    .prepare("SELECT * FROM projects ORDER BY id DESC")
    .all();

  res.json({
    success: true,
    data: projects,
  });
});

// Get one project
router.get("/:id", (req, res) => {
  const project = db
    .prepare("SELECT * FROM projects WHERE id = ?")
    .get(req.params.id);

  if (!project) {
    return res.status(404).json({
      success: false,
      message: "Project not found",
    });
  }

  res.json({
    success: true,
    data: project,
  });
});

// Add project
router.post("/", auth, (req, res) => {
  const {
    title,
    description,
    image,
    technologies,
    github_url,
    live_url,
    featured,
  } = req.body;

  if (!title) {
    return res.status(400).json({
      success: false,
      message: "Project title is required",
    });
  }

  const result = db
    .prepare(`
      INSERT INTO projects
      (
        title,
        description,
        image,
        technologies,
        github_url,
        live_url,
        featured
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      title,
      description || "",
      image || "",
      technologies || "",
      github_url || "",
      live_url || "",
      featured ? 1 : 0
    );

  res.json({
    success: true,
    message: "Project added successfully",
    id: result.lastInsertRowid,
  });
});

// Update project
router.put("/:id", auth, (req, res) => {
  const {
    title,
    description,
    image,
    technologies,
    github_url,
    live_url,
    featured,
  } = req.body;

  const result = db
    .prepare(`
      UPDATE projects
      SET title = ?,
          description = ?,
          image = ?,
          technologies = ?,
          github_url = ?,
          live_url = ?,
          featured = ?
      WHERE id = ?
    `)
    .run(
      title,
      description || "",
      image || "",
      technologies || "",
      github_url || "",
      live_url || "",
      featured ? 1 : 0,
      req.params.id
    );

  if (result.changes === 0) {
    return res.status(404).json({
      success: false,
      message: "Project not found",
    });
  }

  res.json({
    success: true,
    message: "Project updated successfully",
  });
});

// Delete project
router.delete("/:id", auth, (req, res) => {
  const result = db
    .prepare("DELETE FROM projects WHERE id = ?")
    .run(req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({
      success: false,
      message: "Project not found",
    });
  }

  res.json({
    success: true,
    message: "Project deleted successfully",
  });
});

module.exports = router;