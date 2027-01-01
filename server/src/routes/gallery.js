const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const db = require("../database/database");
const auth = require("../middleware/auth");

const router = express.Router();
const uploadDir = path.join(__dirname, "../../uploads/gallery");
const maxFileSize = 50 * 1024 * 1024;
const maxPhotoSize = 15 * 1024 * 1024;
const maxFiles = 10;
const mediaTypes = new Map([
  [".jpg", { mimeType: "image/jpeg", kind: "image" }],
  [".jpeg", { mimeType: "image/jpeg", kind: "image" }],
  [".png", { mimeType: "image/png", kind: "image" }],
  [".webp", { mimeType: "image/webp", kind: "image" }],
  [".gif", { mimeType: "image/gif", kind: "image" }],
  [".mp4", { mimeType: "video/mp4", kind: "video" }],
  [".webm", { mimeType: "video/webm", kind: "video" }],
  [".mov", { mimeType: "video/quicktime", kind: "video" }],
]);

fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, callback) => callback(null, uploadDir),
    filename: (req, file, callback) => callback(null, `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: maxFileSize, files: maxFiles },
  fileFilter: (req, file, callback) => {
    const definition = mediaTypes.get(path.extname(file.originalname).toLowerCase());
    if (!definition || definition.mimeType !== file.mimetype.toLowerCase()) {
      return callback(new Error("Choose JPEG, PNG, WebP, or GIF photos, or MP4, WebM, or MOV videos."));
    }
    callback(null, true);
  },
});

function publicMedia(record) {
  const { stored_name: storedName, ...media } = record;
  return {
    ...media,
    kind: media.mime_type.startsWith("video/") ? "video" : "image",
    url: `/uploads/gallery/${storedName}`,
  };
}

function listAlbums(includeUnpublished = false) {
  const albums = db.prepare(`
    SELECT id, title, description, published, sort_order, created_at
    FROM gallery_albums
    ${includeUnpublished ? "" : "WHERE published = 1"}
    ORDER BY sort_order ASC, id DESC
  `).all();
  const media = db.prepare(`
    SELECT id, album_id, caption, original_name, mime_type, size, sort_order, created_at, stored_name
    FROM gallery_media
    ORDER BY album_id ASC, sort_order ASC, id ASC
  `).all();
  const mediaByAlbum = new Map();
  media.forEach((item) => {
    if (!mediaByAlbum.has(item.album_id)) mediaByAlbum.set(item.album_id, []);
    mediaByAlbum.get(item.album_id).push(publicMedia(item));
  });
  return albums.map((album) => ({ ...album, media: mediaByAlbum.get(album.id) || [] }));
}

function removeFile(fileName) {
  const filePath = path.join(uploadDir, path.basename(fileName));
  fs.unlink(filePath, (error) => {
    if (error && error.code !== "ENOENT") console.error("DELETE GALLERY MEDIA FILE ERROR:", error);
  });
}

function removeUploads(files = []) {
  files.forEach((file) => removeFile(file.filename));
}

router.get("/", (req, res) => {
  try {
    res.json({ success: true, albums: listAlbums() });
  } catch (error) {
    console.error("GET PUBLIC GALLERY ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to load the photo and video gallery." });
  }
});

router.get("/admin", auth, (req, res) => {
  try {
    res.json({ success: true, albums: listAlbums(true) });
  } catch (error) {
    console.error("GET ADMIN GALLERY ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to load gallery albums." });
  }
});

router.post("/albums", auth, (req, res) => {
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
  if (!title || title.length > 120 || description.length > 1200) {
    return res.status(400).json({ success: false, message: "Album titles are required (up to 120 characters); descriptions may be up to 1,200 characters." });
  }
  try {
    const result = db.prepare(`
      INSERT INTO gallery_albums (title, description, published, sort_order)
      VALUES (?, ?, 1, (SELECT COALESCE(MIN(sort_order), 0) - 1 FROM gallery_albums))
    `).run(title, description);
    const album = db.prepare("SELECT id, title, description, published, sort_order, created_at FROM gallery_albums WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: "Gallery album created.", album: { ...album, media: [] } });
  } catch (error) {
    console.error("CREATE GALLERY ALBUM ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to create the gallery album." });
  }
});

router.put("/albums/:id", auth, (req, res) => {
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
  const published = req.body?.published;
  if (!/^[1-9]\d*$/.test(req.params.id) || !title || title.length > 120 || description.length > 1200 || typeof published !== "boolean") {
    return res.status(400).json({ success: false, message: "Provide a valid album ID, title, description, and published status." });
  }
  try {
    const result = db.prepare("UPDATE gallery_albums SET title = ?, description = ?, published = ? WHERE id = ?").run(title, description, published ? 1 : 0, Number(req.params.id));
    if (!result.changes) return res.status(404).json({ success: false, message: "Gallery album not found." });
    const album = listAlbums(true).find((item) => item.id === Number(req.params.id));
    res.json({ success: true, message: "Gallery album updated.", album });
  } catch (error) {
    console.error("UPDATE GALLERY ALBUM ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to update the gallery album." });
  }
});

router.delete("/albums/:id", auth, (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.status(400).json({ success: false, message: "Gallery album ID is invalid." });
  try {
    const albumId = Number(req.params.id);
    const existing = db.prepare("SELECT id FROM gallery_albums WHERE id = ?").get(albumId);
    if (!existing) return res.status(404).json({ success: false, message: "Gallery album not found." });
    const files = db.prepare("SELECT stored_name FROM gallery_media WHERE album_id = ?").all(albumId);
    db.transaction(() => {
      db.prepare("DELETE FROM gallery_media WHERE album_id = ?").run(albumId);
      db.prepare("DELETE FROM gallery_albums WHERE id = ?").run(albumId);
    })();
    files.forEach((file) => removeFile(file.stored_name));
    res.json({ success: true, message: "Gallery album and its media were deleted." });
  } catch (error) {
    console.error("DELETE GALLERY ALBUM ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to delete the gallery album." });
  }
});

router.post("/albums/:id/media", auth, (req, res, next) => {
  upload.array("files", maxFiles)(req, res, (error) => {
    if (error) {
      removeUploads(req.files || []);
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Videos and photos must be 50 MB or smaller."
        : error.code === "LIMIT_FILE_COUNT"
          ? `Upload no more than ${maxFiles} photos or videos at a time.`
          : error.message;
      return res.status(400).json({ success: false, message });
    }
    next();
  });
}, (req, res) => {
  const albumId = Number(req.params.id);
  const files = req.files || [];
  const caption = typeof req.body?.caption === "string" ? req.body.caption.trim() : "";
  if (!/^[1-9]\d*$/.test(req.params.id) || !files.length || caption.length > 180) {
    removeUploads(files);
    return res.status(400).json({ success: false, message: "Select an album and at least one photo or video. Captions may be up to 180 characters." });
  }
  if (files.some((file) => mediaTypes.get(path.extname(file.originalname).toLowerCase()).kind === "image" && file.size > maxPhotoSize)) {
    removeUploads(files);
    return res.status(400).json({ success: false, message: "Photos must be 15 MB or smaller; videos may be up to 50 MB." });
  }

  try {
    const album = db.prepare("SELECT id FROM gallery_albums WHERE id = ?").get(albumId);
    if (!album) {
      removeUploads(files);
      return res.status(404).json({ success: false, message: "Gallery album not found." });
    }
    const addMedia = db.transaction(() => {
      const nextOrder = db.prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 AS value FROM gallery_media WHERE album_id = ?").get(albumId).value;
      const insert = db.prepare(`
        INSERT INTO gallery_media (album_id, caption, original_name, stored_name, mime_type, size, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      files.forEach((file, index) => {
        const definition = mediaTypes.get(path.extname(file.originalname).toLowerCase());
        const safeOriginalName = path.basename(file.originalname.replace(/\\/g, "/")).slice(0, 255);
        const safeCaption = caption || safeOriginalName.replace(/\.[^.]+$/, "");
        insert.run(albumId, safeCaption, safeOriginalName, file.filename, definition.mimeType, file.size, nextOrder + index);
      });
    });
    addMedia();
    const savedAlbum = listAlbums(true).find((item) => item.id === albumId);
    res.status(201).json({ success: true, message: `${files.length} photo${files.length === 1 ? "" : "s"} or video${files.length === 1 ? "" : "s"} added.`, album: savedAlbum });
  } catch (error) {
    removeUploads(files);
    console.error("UPLOAD GALLERY MEDIA ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to add media to this album." });
  }
});

router.put("/media/:id", auth, (req, res) => {
  const caption = typeof req.body?.caption === "string" ? req.body.caption.trim() : "";
  if (!/^[1-9]\d*$/.test(req.params.id) || caption.length > 180) {
    return res.status(400).json({ success: false, message: "Media ID is invalid or caption is too long." });
  }
  try {
    const result = db.prepare("UPDATE gallery_media SET caption = ? WHERE id = ?").run(caption, Number(req.params.id));
    if (!result.changes) return res.status(404).json({ success: false, message: "Gallery media not found." });
    res.json({ success: true, message: "Media caption updated." });
  } catch (error) {
    console.error("UPDATE GALLERY MEDIA ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to update the media caption." });
  }
});

router.delete("/media/:id", auth, (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) return res.status(400).json({ success: false, message: "Gallery media ID is invalid." });
  try {
    const media = db.prepare("SELECT id, stored_name FROM gallery_media WHERE id = ?").get(Number(req.params.id));
    if (!media) return res.status(404).json({ success: false, message: "Gallery media not found." });
    db.prepare("DELETE FROM gallery_media WHERE id = ?").run(media.id);
    removeFile(media.stored_name);
    res.json({ success: true, message: "Gallery media deleted." });
  } catch (error) {
    console.error("DELETE GALLERY MEDIA ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to delete this gallery media." });
  }
});

module.exports = router;
