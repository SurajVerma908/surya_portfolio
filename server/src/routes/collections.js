const express = require("express");
const db = require("../database/database");
const auth = require("../middleware/auth");

const collectionDefinitions = {
  education: {
    table: "education",
    fields: ["degree", "institution", "year", "description"],
    required: ["degree", "institution"],
  },
  experience: {
    table: "experience",
    fields: ["position", "company", "start_date", "end_date", "description"],
    required: ["position", "company"],
  },
  services: {
    table: "services",
    fields: ["title", "description", "icon"],
    required: ["title"],
  },
  "social-links": {
    table: "social_links",
    fields: ["platform", "url", "icon"],
    required: ["platform", "url"],
  },
};

function createCollectionRouter(collectionName) {
  const definition = collectionDefinitions[collectionName];
  if (!definition) throw new Error(`Unknown portfolio collection: ${collectionName}`);

  const router = express.Router();
  const { table, fields, required } = definition;

  function validate(body) {
    return required.every((field) => typeof body[field] === "string" && body[field].trim());
  }

  router.get("/", (req, res) => {
    try {
      const records = db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all();
      res.json({ success: true, data: records });
    } catch (error) {
      console.error(`GET ${collectionName} ERROR:`, error);
      res.status(500).json({ success: false, message: `Unable to load ${collectionName}.` });
    }
  });

  router.post("/", auth, (req, res) => {
    if (!validate(req.body)) {
      return res.status(400).json({ success: false, message: `Please complete: ${required.join(", ")}.` });
    }
    try {
      const values = fields.map((field) => String(req.body[field] || "").trim());
      const placeholders = fields.map(() => "?").join(", ");
      const result = db.prepare(`INSERT INTO ${table} (${fields.join(", ")}) VALUES (${placeholders})`).run(...values);
      const record = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(result.lastInsertRowid);
      res.status(201).json({ success: true, message: `${collectionName} record added.`, data: record });
    } catch (error) {
      console.error(`CREATE ${collectionName} ERROR:`, error);
      res.status(500).json({ success: false, message: `Unable to save ${collectionName} record.` });
    }
  });

  router.put("/:id", auth, (req, res) => {
    if (!validate(req.body)) {
      return res.status(400).json({ success: false, message: `Please complete: ${required.join(", ")}.` });
    }
    try {
      const values = fields.map((field) => String(req.body[field] || "").trim());
      const assignments = fields.map((field) => `${field} = ?`).join(", ");
      const result = db.prepare(`UPDATE ${table} SET ${assignments} WHERE id = ?`).run(...values, req.params.id);
      if (!result.changes) return res.status(404).json({ success: false, message: "Record not found." });
      res.json({ success: true, message: `${collectionName} record updated.` });
    } catch (error) {
      console.error(`UPDATE ${collectionName} ERROR:`, error);
      res.status(500).json({ success: false, message: `Unable to update ${collectionName} record.` });
    }
  });

  router.delete("/:id", auth, (req, res) => {
    try {
      const result = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
      if (!result.changes) return res.status(404).json({ success: false, message: "Record not found." });
      res.json({ success: true, message: `${collectionName} record deleted.` });
    } catch (error) {
      console.error(`DELETE ${collectionName} ERROR:`, error);
      res.status(500).json({ success: false, message: `Unable to delete ${collectionName} record.` });
    }
  });

  return router;
}

module.exports = { createCollectionRouter };
