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
const walkingVideoTypes = new Map([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
  ["video/quicktime", ".mov"],
  ["image/gif", ".gif"],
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
   PROFILE UPLOAD DIRECTORY
===================================================== */

const uploadDir = path.join(
  __dirname,
  "../../uploads/profile"
);

fs.mkdirSync(uploadDir, { recursive: true });

/* =====================================================
   IMAGE STORAGE
===================================================== */

const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    generatedFilename("profile", imageTypes)(req, file, cb);
  },
});

const imageUpload = multer({
  storage: imageStorage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: acceptTypes(imageTypes, "Only JPEG, PNG, WebP and GIF images are allowed."),
});

/* =====================================================
   VIDEO STORAGE
===================================================== */

const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    generatedFilename("walking", walkingVideoTypes)(req, file, cb);
  },
});

const videoUpload = multer({
  storage: videoStorage,

  limits: {
    fileSize: 100 * 1024 * 1024,
  },

  fileFilter: acceptTypes(walkingVideoTypes, "Only MP4, WebM, MOV and GIF files are allowed."),
});

/* =====================================================
   GET PROFILE
===================================================== */

router.get("/", async (req, res) => {
  try {
    const profile = db
      .prepare(
        "SELECT * FROM profile WHERE id = 1"
      )
      .get();

    res.json({
      success: true,
      data: profile || null,
    });
  } catch (error) {
    console.error("GET PROFILE ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* =====================================================
   SAVE PROFILE
===================================================== */

router.post("/", auth, async (req, res) => {
  try {
    const {
      name,
      title,
      subtitle,
      bio,
      email,
      phone,
      address,
      website,
      github,
      linkedin,
      facebook,
      instagram,
    } = req.body;

    db.prepare(`
      UPDATE profile
      SET
        name = ?,
        title = ?,
        subtitle = ?,
        bio = ?,
        email = ?,
        phone = ?,
        address = ?,
        website = ?,
        github = ?,
        linkedin = ?,
        facebook = ?,
        instagram = ?
      WHERE id = 1
    `).run(
      name || "",
      title || "",
      subtitle || "",
      bio || "",
      email || "",
      phone || "",
      address || "",
      website || "",
      github || "",
      linkedin || "",
      facebook || "",
      instagram || ""
    );

    const profile = db
      .prepare(
        "SELECT * FROM profile WHERE id = 1"
      )
      .get();

    res.json({
      success: true,
      message:
        "Profile information saved successfully.",
      data: profile,
    });
  } catch (error) {
    console.error("SAVE PROFILE ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

/* =====================================================
   PROFILE PHOTO
===================================================== */

router.post(
  "/photo",
  auth,
  imageUpload.single("photo"),
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a profile photo.",
        });
      }

      const photoPath =
        `/uploads/profile/${req.file.filename}`;

      db.prepare(`
        UPDATE profile
        SET profile_image = ?
        WHERE id = 1
      `).run(photoPath);

      const profile = db
        .prepare(
          "SELECT * FROM profile WHERE id = 1"
        )
        .get();

      res.json({
        success: true,
        message:
          "Profile photo uploaded successfully.",
        profile_image: photoPath,
        data: profile,
      });
    } catch (error) {
      console.error(
        "PROFILE PHOTO ERROR:",
        error
      );

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

/* =====================================================
   WALKING CHARACTER VIDEO
===================================================== */

router.post(
  "/walking-video",
  auth,
  videoUpload.single("video"),
  (req, res) => {
    try {
      console.log(
        "WALKING VIDEO ROUTE CALLED"
      );

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message:
            "Please select a walking video.",
        });
      }

      const videoPath =
        `/uploads/profile/${req.file.filename}`;

      console.log(
        "Walking video:",
        videoPath
      );

      db.prepare(`
        UPDATE profile
        SET walking_video = ?
        WHERE id = 1
      `).run(videoPath);

      const profile = db
        .prepare(
          "SELECT * FROM profile WHERE id = 1"
        )
        .get();

      res.json({
        success: true,

        message:
          "Walking character uploaded successfully.",

        video: videoPath,

        walking_video: videoPath,

        path: videoPath,

        url: videoPath,

        data: profile,
      });
    } catch (error) {
      console.error(
        "WALKING VIDEO ERROR:",
        error
      );

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

/* =====================================================
   RESET PROFILE
===================================================== */

router.post(
  "/reset",
  auth,
  (req, res) => {
    try {
      db.prepare(`
        UPDATE profile
        SET
          name = ?,
          title = ?,
          subtitle = ?,
          bio = ?
        WHERE id = 1
      `).run(
        "Surya Dev Prasad Kurmi",
        "Computer Teacher & Software Developer",
        "Educator • Developer • Technology Enthusiast",
        "I am a computer teacher and software developer passionate about education, technology and building useful digital solutions."
      );

      const profile = db
        .prepare(
          "SELECT * FROM profile WHERE id = 1"
        )
        .get();

      res.json({
        success: true,
        message:
          "Profile reset to default.",
        data: profile,
      });
    } catch (error) {
      console.error(
        "RESET PROFILE ERROR:",
        error
      );

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

module.exports = router;
