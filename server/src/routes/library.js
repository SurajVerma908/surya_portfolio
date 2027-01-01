const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const db = require("../database/database");
const auth = require("../middleware/auth");

const router = express.Router();
const uploadDir = path.join(__dirname, "../../uploads/library");
const maxFileSize = 25 * 1024 * 1024;
const textFileSizeLimit = 2 * 1024 * 1024;
const academicLevels = new Set(["School level", "Higher secondary", "Bachelor", "Other"]);

const fileTypes = new Map([
  [".pdf", { mimeTypes: ["application/pdf"], mimeType: "application/pdf" }],
  [".jpg", { mimeTypes: ["image/jpeg"], mimeType: "image/jpeg" }],
  [".jpeg", { mimeTypes: ["image/jpeg"], mimeType: "image/jpeg" }],
  [".png", { mimeTypes: ["image/png"], mimeType: "image/png" }],
  [".webp", { mimeTypes: ["image/webp"], mimeType: "image/webp" }],
  [".gif", { mimeTypes: ["image/gif"], mimeType: "image/gif" }],
  [".txt", { mimeTypes: ["text/plain"], mimeType: "text/plain" }],
  [".md", { mimeTypes: ["text/markdown", "text/plain"], mimeType: "text/markdown" }],
]);

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, uploadDir),
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: maxFileSize, files: 1 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const definition = fileTypes.get(extension);
    if (!definition || !definition.mimeTypes.includes(file.mimetype.toLowerCase())) {
      return callback(new Error("Use a PDF, JPG, PNG, WebP, GIF, TXT, or Markdown file."));
    }
    callback(null, true);
  },
});

function publicFile(record) {
  const { stored_name: storedName, ...metadata } = record;
  return { ...metadata, url: `/uploads/library/${storedName}` };
}

function listFiles() {
  return db.prepare(`
    SELECT id, title, description, academic_level, class_name, subject_name, category, original_name, mime_type, size, created_at, sort_order, stored_name
    FROM library_files
    ORDER BY sort_order ASC, id DESC
  `).all().map(publicFile);
}

router.get("/", (req, res) => {
  try {
    res.json({ success: true, data: listFiles() });
  } catch (error) {
    console.error("GET LIBRARY FILES ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to load the file library." });
  }
});

router.put("/order", auth, (req, res) => {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.some((id) => !Number.isSafeInteger(id) || id < 1) || new Set(ids).size !== ids.length) {
    return res.status(400).json({ success: false, message: "Provide each published file ID exactly once." });
  }

  try {
    const saveOrder = db.transaction(() => {
      const existingIds = db.prepare("SELECT id FROM library_files").all().map((file) => file.id);
      if (existingIds.length !== ids.length || existingIds.some((id) => !ids.includes(id))) {
        return false;
      }

      const updateOrder = db.prepare("UPDATE library_files SET sort_order = ? WHERE id = ?");
      ids.forEach((id, index) => updateOrder.run(index, id));
      return true;
    });

    if (!saveOrder()) {
      return res.status(409).json({ success: false, message: "The published file list changed. Reload the library and try again." });
    }
    res.json({ success: true, message: "File order saved.", data: listFiles() });
  } catch (error) {
    console.error("SAVE LIBRARY FILE ORDER ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to save the file order." });
  }
});

router.post("/", auth, (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next();
  });
}, (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const description = typeof req.body.description === "string" ? req.body.description.trim() : "";
  const academicLevel = typeof req.body.academic_level === "string" ? req.body.academic_level.trim() : "";
  const className = typeof req.body.class_name === "string" ? req.body.class_name.trim() : "";
  const subjectName = typeof req.body.subject_name === "string" ? req.body.subject_name.trim() : "";
  const category = typeof req.body.category === "string" ? req.body.category.trim() : "";
  const removeUpload = () => {
    if (req.file) fs.unlink(req.file.path, (error) => {
      if (error) console.error("REMOVE INVALID LIBRARY UPLOAD ERROR:", error);
    });
  };

  if (!req.file) {
    return res.status(400).json({ success: false, message: "Choose a file to upload." });
  }
  if (!title || title.length > 120 || !academicLevels.has(academicLevel) || description.length > 1200 || className.length > 80 || subjectName.length > 80 || category.length > 60) {
    removeUpload();
    return res.status(400).json({ success: false, message: "Choose School level, Higher secondary, Bachelor, or Other. The title may be up to 120 characters; class and subject up to 80 each, description up to 1,200, and material type up to 60." });
  }
  if ([".txt", ".md"].includes(path.extname(req.file.originalname).toLowerCase()) && req.file.size > textFileSizeLimit) {
    removeUpload();
    return res.status(400).json({ success: false, message: "Text and Markdown notes must be 2 MB or smaller." });
  }

  try {
    const extension = path.extname(req.file.originalname).toLowerCase();
    const mimeType = fileTypes.get(extension).mimeType;
    const saveFile = db.transaction(() => {
      const sortOrder = db.prepare("SELECT COALESCE(MIN(sort_order), 0) - 1 AS value FROM library_files").get().value;
      const result = db.prepare(`
        INSERT INTO library_files (title, description, academic_level, class_name, subject_name, category, original_name, stored_name, mime_type, size, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        title,
        description,
        academicLevel,
        className,
        subjectName,
        category,
        path.basename(req.file.originalname.replace(/\\/g, "/")).slice(0, 255),
        req.file.filename,
        mimeType,
        req.file.size,
        sortOrder
      );
      return db.prepare("SELECT * FROM library_files WHERE id = ?").get(result.lastInsertRowid);
    });
    const saved = saveFile();
    res.status(201).json({ success: true, message: "File added to the library.", data: publicFile(saved) });
  } catch (error) {
    removeUpload();
    console.error("SAVE LIBRARY FILE ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to save this file." });
  }
});

router.delete("/:id", auth, (req, res) => {
  try {
    const record = db.prepare("SELECT id, stored_name FROM library_files WHERE id = ?").get(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: "File not found." });

    db.prepare("DELETE FROM library_files WHERE id = ?").run(record.id);
    const filePath = path.join(uploadDir, path.basename(record.stored_name));
    fs.unlink(filePath, (error) => {
      if (error && error.code !== "ENOENT") console.error("DELETE LIBRARY FILE ERROR:", error);
    });
    res.json({ success: true, message: "File removed from the library." });
  } catch (error) {
    console.error("DELETE LIBRARY RECORD ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to delete this file." });
  }
});

module.exports = router;
