const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const db = require("../database/database");
const auth = require("../middleware/auth");

const router = express.Router();

const imageTypes = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
]);
const videoTypes = new Map([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
  ["video/quicktime", ".mov"],
]);
function generatedFilename(prefix, types) {
  return (req, file, cb) => cb(null, `${prefix}-${Date.now()}-${require("crypto").randomBytes(8).toString("hex")}${types.get(file.mimetype)}`);
}
function acceptTypes(types, message) {
  return (req, file, cb) => types.has(file.mimetype)
    ? cb(null, true)
    : cb(new Error(message));
}

/* =====================================================
   DIRECTORIES
===================================================== */

const logoDir = path.join(__dirname, "../../uploads/logo");
const videoDir = path.join(__dirname, "../../uploads/videos");

fs.mkdirSync(logoDir, { recursive: true });
fs.mkdirSync(videoDir, { recursive: true });

/* =====================================================
   LOGO UPLOAD
===================================================== */

const logoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, logoDir);
  },

  filename: generatedFilename("logo", imageTypes),
});

const logoUpload = multer({
  storage: logoStorage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: acceptTypes(imageTypes, "Only JPEG, PNG, WebP and GIF logos are allowed."),
});

/* =====================================================
   HERO VIDEO UPLOAD
===================================================== */

const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, videoDir);
  },

  filename: generatedFilename("hero", videoTypes),
});

const videoUpload = multer({
  storage: videoStorage,

  limits: {
    fileSize: 200 * 1024 * 1024,
  },

  fileFilter: acceptTypes(videoTypes, "Only MP4, WebM and MOV video files are allowed."),
});

/* =====================================================
   GET SETTINGS
===================================================== */

router.get("/", (req, res) => {
  try {
    const rows = db
      .prepare(
        "SELECT key, value FROM settings"
      )
      .all();

    const settings = {};

    rows.forEach((row) => {
      if (row.key === "page_content") return;
      if (row.key === "hero_slides") {
        try {
          settings.hero_slides = JSON.parse(row.value || "[]");
        } catch {
          settings.hero_slides = [];
        }
      } else {
        settings[row.key] = row.value;
      }
    });

    res.json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("GET SETTINGS ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

router.put("/", auth, (req, res) => {
  try {
    const siteName = typeof req.body.site_name === "string"
      ? req.body.site_name.trim().slice(0, 80)
      : null;
    const validThemes = new Set(["editorial", "cinematic", "showcase", "minimal", "developer"]);
    const homeTheme = req.body.home_theme;
    let heroSlides;

    if (siteName !== null && !siteName) {
      return res.status(400).json({ success: false, message: "Site name is required." });
    }

    if (homeTheme !== undefined && !validThemes.has(homeTheme)) {
      return res.status(400).json({ success: false, message: "Choose a supported homepage theme." });
    }

    if (req.body.hero_slides !== undefined) {
      if (!Array.isArray(req.body.hero_slides) || req.body.hero_slides.length > 10) {
        return res.status(400).json({ success: false, message: "Add up to 10 homepage slides." });
      }

      heroSlides = req.body.hero_slides.map((slide) => ({
        label: typeof slide?.label === "string" ? slide.label.trim().slice(0, 100) : "",
        title: typeof slide?.title === "string" ? slide.title.trim().slice(0, 160) : "",
        description: typeof slide?.description === "string" ? slide.description.trim().slice(0, 600) : "",
      }));

      if (heroSlides.some((slide) => !slide.title)) {
        return res.status(400).json({ success: false, message: "Every homepage slide needs a title." });
      }
    }

    const upsertSetting = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);
    if (siteName !== null) upsertSetting.run("site_name", siteName);
    if (homeTheme !== undefined) upsertSetting.run("home_theme", homeTheme);
    if (heroSlides !== undefined) upsertSetting.run("hero_slides", JSON.stringify(heroSlides));

    res.json({
      success: true,
      message: "Settings saved.",
      settings: {
        ...(siteName !== null ? { site_name: siteName } : {}),
        ...(homeTheme !== undefined ? { home_theme: homeTheme } : {}),
        ...(heroSlides !== undefined ? { hero_slides: heroSlides } : {}),
      },
    });
  } catch (error) {
    console.error("SAVE SETTINGS ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to save settings." });
  }
});

/* =====================================================
   UPLOAD LOGO

   POST /api/settings/logo
===================================================== */

router.post(
  "/logo",
  auth,
  logoUpload.single("logo"),
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "No logo file received.",
        });
      }

      const logoPath =
        `/uploads/logo/${req.file.filename}`;

      const saveLogo = db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `);
      const saveBothLogoKeys = db.transaction(() => {
        saveLogo.run("logo", logoPath);
        saveLogo.run("site_logo", logoPath);
      });
      saveBothLogoKeys();

      res.json({
        success: true,
        message: "Logo uploaded successfully.",
        logo: logoPath,
        path: logoPath,
        url: logoPath,
      });

    } catch (error) {
      console.error("LOGO UPLOAD ERROR:");
      console.error(error);

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

/* =====================================================
   UPLOAD HERO VIDEO

   POST /api/settings/video
===================================================== */

router.post(
  "/video",
  auth,
  videoUpload.single("video"),
  (req, res) => {
    try {
      console.log("================================");
      console.log("HERO VIDEO UPLOAD REQUEST");
      console.log("================================");

      if (!req.file) {
        console.log("No video file received.");

        return res.status(400).json({
          success: false,
          message: "No hero video file received.",
        });
      }

      console.log("File:");
      console.log(req.file);

      const videoPath =
        `/uploads/videos/${req.file.filename}`;

      console.log(
        "Saving video path:",
        videoPath
      );

      const exists = db
        .prepare(
          "SELECT id FROM settings WHERE key = ?"
        )
        .get("hero_video");

      if (exists) {
        db.prepare(`
          UPDATE settings
          SET value = ?
          WHERE key = 'hero_video'
        `).run(videoPath);
      } else {
        db.prepare(`
          INSERT INTO settings (key, value)
          VALUES ('hero_video', ?)
        `).run(videoPath);
      }

      console.log(
        "Hero video saved successfully."
      );

      res.json({
        success: true,

        message:
          "Hero video uploaded successfully.",

        video: videoPath,

        hero_video: videoPath,

        path: videoPath,

        url: videoPath,
      });

    } catch (error) {
      console.error(
        "================================"
      );

      console.error(
        "HERO VIDEO UPLOAD ERROR:"
      );

      console.error(error);

      console.error(
        "================================"
      );

      res.status(500).json({
        success: false,
        message:
          error.message ||
          "Hero video upload failed.",
      });
    }
  }
);

/* =====================================================
   MULTER / UPLOAD ERROR HANDLER
===================================================== */

router.use(
  (error, req, res, next) => {
    console.error(
      "SETTINGS UPLOAD ERROR:"
    );

    console.error(error);

    if (error instanceof multer.MulterError) {
      return res.status(400).json({
        success: false,
        message:
          `Upload error: ${error.message}`,
      });
    }

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next();
  }
);

module.exports = router;
