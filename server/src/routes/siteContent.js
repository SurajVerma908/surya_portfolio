const express = require("express");
const db = require("../database/database");
const auth = require("../middleware/auth");
const sanitizePageHtml = require("../utils/sanitizePageHtml");

const router = express.Router();
const defaultMenuItems = [
  ["home", "Home", "/"],
  ["about", "About", "/about"],
  ["skills", "Skills", "/skills"],
  ["education", "Education", "/education"],
  ["experience", "Experience", "/experience"],
  ["projects", "Projects", "/projects"],
  ["library", "Library", "/library"],
  ["gallery", "Gallery", "/gallery"],
  ["services", "Services", "/services"],
  ["contact", "Contact", "/contact"],
].map(([id, label, href]) => ({ id, label, href, visible: true }));

function readSetting(key, fallback) {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key);
  return row ? JSON.parse(row.value) : fallback;
}

function readContent() {
  const pages = readSetting("custom_pages", []).map((page) => ({
    ...page,
    body: sanitizePageHtml(page.body),
  }));
  return {
    pages,
    menuItems: readSetting("menu_items", defaultMenuItems),
  };
}

function validPage(page) {
  return page &&
    typeof page.id === "string" &&
    page.id.length <= 80 &&
    typeof page.title === "string" &&
    page.title.trim().length > 0 &&
    page.title.length <= 100 &&
    typeof page.slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug) &&
    typeof page.body === "string" &&
    page.body.length <= 50000 &&
    typeof page.published === "boolean";
}

function validMenuItem(item) {
  if (!item || typeof item.id !== "string" || item.id.length > 80 ||
    typeof item.label !== "string" || !item.label.trim() || item.label.length > 60 ||
    typeof item.href !== "string" || item.href.length > 2048 ||
    typeof item.visible !== "boolean" ||
    (item.parentId !== undefined && item.parentId !== "" &&
      (typeof item.parentId !== "string" || item.parentId.length > 80))) {
    return false;
  }

  if (item.href.startsWith("/") && !item.href.startsWith("//")) {
    return !item.href.startsWith("/admin") && !item.href.startsWith("/api");
  }

  try {
    return new URL(item.href).protocol === "https:";
  } catch {
    return false;
  }
}

router.get("/", (req, res) => {
  try {
    const { pages, menuItems } = readContent();
    const menuItemsById = new Map(menuItems.map((item) => [item.id, item]));
    const visibleMenuItems = menuItems.filter((item) => {
      const visited = new Set();
      let current = item;
      while (current) {
        if (!current.visible || visited.has(current.id)) return false;
        visited.add(current.id);
        if (!current.parentId) return true;
        current = menuItemsById.get(current.parentId);
      }
      return false;
    });
    res.json({
      success: true,
      pages: pages.filter((page) => page.published),
      menuItems: visibleMenuItems,
    });
  } catch (error) {
    console.error("GET PUBLIC SITE CONTENT ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to load public pages and menu." });
  }
});

router.get("/admin", auth, (req, res) => {
  try {
    res.json({ success: true, ...readContent() });
  } catch (error) {
    console.error("GET ADMIN SITE CONTENT ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to load pages and menu." });
  }
});

router.put("/", auth, (req, res) => {
  const { pages, menuItems } = req.body || {};
  if (!Array.isArray(pages) || pages.length > 50 || !pages.every(validPage)) {
    return res.status(400).json({ success: false, message: "Pages need a title, valid URL slug, text content, and publish status. You can save up to 50 pages." });
  }
  if (!Array.isArray(menuItems) || menuItems.length > 30 || !menuItems.every(validMenuItem)) {
    return res.status(400).json({ success: false, message: "Menu links need a label and a safe internal path or HTTPS URL. You can save up to 30 links." });
  }

  const pageIds = pages.map((page) => page.id);
  const pageSlugs = pages.map((page) => page.slug);
  const menuIds = menuItems.map((item) => item.id);
  if (new Set(pageIds).size !== pages.length || new Set(pageSlugs).size !== pages.length ||
    new Set(menuIds).size !== menuItems.length) {
    return res.status(400).json({ success: false, message: "Page IDs, page URLs, and menu item IDs must be unique." });
  }

  const menuItemsById = new Map(menuItems.map((item) => [item.id, item]));
  for (const item of menuItems) {
    if (item.parentId && (!menuItemsById.has(item.parentId) || item.parentId === item.id)) {
      return res.status(400).json({ success: false, message: "Every parent menu item must exist and cannot be the item itself." });
    }

    const visited = new Set([item.id]);
    let parentId = item.parentId;
    while (parentId) {
      if (visited.has(parentId)) {
        return res.status(400).json({ success: false, message: "Navigation items cannot be nested inside themselves." });
      }
      visited.add(parentId);
      parentId = menuItemsById.get(parentId)?.parentId;
    }
  }

  const publishedPageSlugs = new Set(pages.filter((page) => page.published).map((page) => page.slug));
  const brokenPageLink = menuItems.some((item) => {
    const match = item.href.match(/^\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
    return match && !publishedPageSlugs.has(match[1]);
  });
  if (brokenPageLink) {
    return res.status(400).json({ success: false, message: "Menu links to custom pages must point to a published page." });
  }

  try {
    const safePages = pages.map((page) => ({
      ...page,
      title: page.title.trim(),
      body: sanitizePageHtml(page.body),
    }));
    const saveSetting = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);
    db.transaction(() => {
      saveSetting.run("custom_pages", JSON.stringify(safePages));
      saveSetting.run("menu_items", JSON.stringify(menuItems));
    })();

    res.json({ success: true, message: "Pages and menu saved." });
  } catch (error) {
    console.error("SAVE SITE CONTENT ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to save pages and menu." });
  }
});

module.exports = router;
