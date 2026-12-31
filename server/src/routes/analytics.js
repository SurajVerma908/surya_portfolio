const express = require("express");
const db = require("../database/database");

const router = express.Router();

router.post("/visit", (req, res) => {
  const { visitorId } = req.body || {};
  if (typeof visitorId !== "string" || !/^[a-f0-9-]{20,64}$/i.test(visitorId)) {
    return res.status(400).json({ success: false, message: "A valid visitor ID is required" });
  }

  try {
    db.prepare(`
      INSERT INTO visitors (visitor_id) VALUES (?)
      ON CONFLICT(visitor_id) DO UPDATE SET
        last_seen = CURRENT_TIMESTAMP,
        visit_count = visitors.visit_count + 1
    `).run(visitorId);
    return res.json({ success: true });
  } catch (error) {
    console.error("Visitor tracking error:", error);
    return res.status(500).json({ success: false, message: "Unable to record visit" });
  }
});

module.exports = router;
