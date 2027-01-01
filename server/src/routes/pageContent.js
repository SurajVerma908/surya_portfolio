const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const db = require("../database/database");
const auth = require("../middleware/auth");
const sanitizePageHtml = require("../utils/sanitizePageHtml");

const router = express.Router();
const pageIdPattern = /^(home|about|skills|education|experience|projects|services|contact|library|gallery|custom:[a-z0-9]+(?:-[a-z0-9]+)*)$/;
const uploadDir = path.join(__dirname, "../../uploads/page-content");
const imageTypes = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
]);
const pageFontFamilies = new Set(["", "system", "serif", "mono"]);
const pageFontSizes = new Set(["", "14px", "16px", "18px", "20px"]);
const pageSizes = new Set(["", "a4", "letter", "legal"]);
const pageOrientations = new Set(["portrait", "landscape"]);
const pageMargins = new Set(["", "narrow", "moderate", "normal", "wide"]);

fs.mkdirSync(uploadDir, { recursive: true });

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, callback) => callback(null, uploadDir),
    filename: (req, file, callback) => callback(null, `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${imageTypes.get(file.mimetype.toLowerCase())}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!imageTypes.has(file.mimetype.toLowerCase())) {
      return callback(new Error("Choose a JPEG, PNG, WebP, or GIF image under 5 MB."));
    }
    callback(null, true);
  },
});

function readPageContent() {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get("page_content");
  if (!row) return { pages: {} };
  const content = JSON.parse(row.value);
  if (!content || !content.pages || typeof content.pages !== "object" || Array.isArray(content.pages)) {
    throw new Error("Stored page content has an invalid format.");
  }
  return content;
}

function validText(value, maxLength) {
  return value === undefined || (typeof value === "string" && value.length <= maxLength);
}

function validColor(value) {
  return value === undefined || value === "" || (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value));
}

function validAppearance(appearance) {
  return appearance === undefined || Boolean(
    appearance && typeof appearance === "object" && !Array.isArray(appearance) &&
    Object.keys(appearance).every((key) => ["backgroundColor", "textColor", "fontFamily", "fontSize", "pageBorderColor", "pageSize", "pageOrientation", "pageMargins"].includes(key)) &&
    validColor(appearance.backgroundColor) &&
    validColor(appearance.textColor) &&
    validColor(appearance.pageBorderColor) &&
    (appearance.fontFamily === undefined || pageFontFamilies.has(appearance.fontFamily)) &&
    (appearance.fontSize === undefined || pageFontSizes.has(appearance.fontSize)) &&
    (appearance.pageSize === undefined || pageSizes.has(appearance.pageSize)) &&
    (appearance.pageOrientation === undefined || pageOrientations.has(appearance.pageOrientation)) &&
    (appearance.pageMargins === undefined || pageMargins.has(appearance.pageMargins))
  );
}

function validHref(href) {
  if (!href) return true;
  if (href.startsWith("/") && !href.startsWith("//")) {
    return !href.startsWith("/admin") && !href.startsWith("/api");
  }
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}

function validPageContent(page) {
  if (!page || typeof page !== "object" || Array.isArray(page) ||
    !validText(page.eyebrow, 100) || !validText(page.title, 160) || !validText(page.intro, 1200) ||
    !validAppearance(page.appearance)) {
    return false;
  }

  const visibility = page.visibility || {};
  if (typeof visibility !== "object" || Array.isArray(visibility) ||
    Object.keys(visibility).length > 20 ||
    Object.entries(visibility).some(([key, value]) => !/^[a-z][a-z0-9_-]{0,40}$/.test(key) || typeof value !== "boolean")) {
    return false;
  }

  if (!Array.isArray(page.sections) || page.sections.length > 20) return false;
  const totalCharacters = [
    page.eyebrow,
    page.title,
    page.intro,
    ...page.sections.flatMap((section) => [section?.eyebrow, section?.title, section?.body, section?.href, section?.linkLabel]),
  ].reduce((total, value) => total + (typeof value === "string" ? value.length : 0), 0);
  if (totalCharacters > 120000) return false;
  const ids = new Set();
  return page.sections.every((section) => {
    if (!section || typeof section !== "object" ||
      typeof section.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(section.id) ||
      ids.has(section.id) ||
      !validText(section.eyebrow, 100) ||
      !validText(section.title, 160) ||
      !validText(section.body, 30000) ||
      !validText(section.href, 2048) ||
      !validText(section.linkLabel, 80) ||
      typeof section.visible !== "boolean" ||
      !validHref(section.href || "")) {
      return false;
    }
    ids.add(section.id);
    return true;
  });
}

function sanitizePage(page) {
  return {
    eyebrow: typeof page.eyebrow === "string" ? page.eyebrow.trim() : "",
    title: typeof page.title === "string" ? page.title.trim() : "",
    intro: typeof page.intro === "string" ? page.intro : "",
    visibility: page.visibility && typeof page.visibility === "object" && !Array.isArray(page.visibility) ? page.visibility : {},
    appearance: {
      backgroundColor: validColor(page.appearance?.backgroundColor) ? page.appearance?.backgroundColor || "" : "",
      textColor: validColor(page.appearance?.textColor) ? page.appearance?.textColor || "" : "",
      pageBorderColor: validColor(page.appearance?.pageBorderColor) ? page.appearance?.pageBorderColor || "" : "",
      fontFamily: pageFontFamilies.has(page.appearance?.fontFamily) ? page.appearance.fontFamily : "",
      fontSize: pageFontSizes.has(page.appearance?.fontSize) ? page.appearance.fontSize : "",
      pageSize: pageSizes.has(page.appearance?.pageSize) ? page.appearance.pageSize : "",
      pageOrientation: pageOrientations.has(page.appearance?.pageOrientation) ? page.appearance.pageOrientation : "portrait",
      pageMargins: pageMargins.has(page.appearance?.pageMargins) ? page.appearance.pageMargins : "",
    },
    sections: (Array.isArray(page.sections) ? page.sections : []).map((section) => ({
      ...section,
      eyebrow: typeof section.eyebrow === "string" ? section.eyebrow.trim() : "",
      title: typeof section.title === "string" ? section.title.trim() : "",
      body: sanitizePageHtml(section.body || ""),
      href: typeof section.href === "string" ? section.href.trim() : "",
      linkLabel: typeof section.linkLabel === "string" ? section.linkLabel.trim() : "",
    })),
  };
}

router.post("/upload-image", auth, (req, res, next) => {
  imageUpload.single("image")(req, res, (error) => {
    if (error) {
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Images must be 5 MB or smaller."
        : error.message;
      return res.status(400).json({ success: false, message });
    }
    next();
  });
}, (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Choose an image to upload." });
  }
  res.status(201).json({
    success: true,
    url: `/uploads/page-content/${req.file.filename}`,
  });
});

router.post("/preview", auth, (req, res) => {
  const { pageId, page } = req.body || {};
  if (typeof pageId !== "string" || !pageIdPattern.test(pageId) || !validPageContent(page)) {
    return res.status(400).json({ success: false, message: "Page content is invalid. Check the section fields and try again." });
  }

  try {
    res.json({ success: true, page: sanitizePage(page) });
  } catch (error) {
    console.error("PREVIEW PAGE CONTENT ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to prepare the page preview." });
  }
});

router.get("/", (req, res) => {
  try {
    const pageContent = readPageContent();
    const customPagesRow = db.prepare("SELECT value FROM settings WHERE key = ?").get("custom_pages");
    const savedCustomPages = customPagesRow ? JSON.parse(customPagesRow.value || "[]") : [];
    if (!Array.isArray(savedCustomPages)) throw new Error("Stored custom pages have an invalid format.");
    const publishedCustomPageIds = new Set(savedCustomPages
      .filter((page) => page.published)
      .map((page) => `custom:${page.slug}`));
    const pages = Object.fromEntries(Object.entries(pageContent.pages || {})
      .filter(([id]) => !id.startsWith("custom:") || publishedCustomPageIds.has(id))
      .map(([id, page]) => [id, sanitizePage(page)]));
    res.json({ success: true, pages });
  } catch (error) {
    console.error("GET PUBLIC PAGE CONTENT ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to load editable page content." });
  }
});

router.get("/admin", auth, (req, res) => {
  try {
    const pageContent = readPageContent();
    const pages = Object.fromEntries(Object.entries(pageContent.pages || {}).map(([id, page]) => [id, sanitizePage(page)]));
    res.json({ success: true, pages });
  } catch (error) {
    console.error("GET ADMIN PAGE CONTENT ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to load editable page content." });
  }
});

router.put("/", auth, (req, res) => {
  const { pageId, page } = req.body || {};
  if (typeof pageId !== "string" || !pageIdPattern.test(pageId) || !validPageContent(page)) {
    return res.status(400).json({ success: false, message: "Page content is invalid. Check the section fields and try again." });
  }

  try {
    const pageContent = readPageContent();
    if (!pageContent.pages[pageId] && Object.keys(pageContent.pages).length >= 50) {
      return res.status(400).json({ success: false, message: "Page content can be managed for up to 50 website pages." });
    }
    const nextContent = {
      ...pageContent,
      pages: {
        ...(pageContent.pages || {}),
        [pageId]: sanitizePage(page),
      },
    };
    db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run("page_content", JSON.stringify(nextContent));
    res.json({ success: true, message: "Page content saved.", page: nextContent.pages[pageId] });
  } catch (error) {
    console.error("SAVE PAGE CONTENT ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to save page content." });
  }
});

module.exports = router;
