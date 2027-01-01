require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const authRoutes = require("./routes/auth");
const profileRoutes = require("./routes/profile");
const projectRoutes = require("./routes/projects");
const messageRoutes = require("./routes/messages");
const dashboardRoutes = require("./routes/dashboard");
const analyticsRoutes = require("./routes/analytics");
const skillsRoutes = require("./routes/skills");
const portfolioRoutes = require("./routes/portfolio");
const settingsRoutes = require("./routes/settings");
const siteContentRoutes = require("./routes/siteContent");
const pageContentRoutes = require("./routes/pageContent");
const libraryRoutes = require("./routes/library");
const galleryRoutes = require("./routes/gallery");
const { createCollectionRouter } = require("./routes/collections");
const rateLimit = require("./middleware/rateLimit");

const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5174";

const allowedOrigins = new Set([
  ...CLIENT_URL.split(",").map((origin) => origin.trim()).filter(Boolean),
  "https://localhost",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:5175",
]);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error(`CORS blocked origin: ${origin}`)
      );
    },

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],

    credentials: true,
  })
);

app.use(
  express.json({
    limit: "1mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

/* =====================================================
   STATIC UPLOADS
===================================================== */

app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "../uploads"),
    { dotfiles: "deny", index: false, setHeaders: (res) => res.set("X-Content-Type-Options", "nosniff") }
  )
);



/* =====================================================
   HEALTH CHECK
===================================================== */

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Portfolio API is running",
    server: "Node.js + Express",
    database: "SQLite",
    time: new Date().toISOString(),
  });
});

/* =====================================================
   API ROUTES
===================================================== */

app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, max: 3, message: "Too many sign-in attempts. Wait 15 minutes and try again." }));
app.use("/api/auth/setup", rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: "Too many setup attempts. Try again later." }));
app.use("/api/auth/password-reset", rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: "Too many recovery attempts. Try again later." }));
app.use("/api/auth", authRoutes);

app.use("/api/profile", profileRoutes);

app.use("/api/projects", projectRoutes);

app.use("/api/messages", messageRoutes);

app.use("/api/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use("/api/skills", skillsRoutes);

app.use("/api/portfolio", portfolioRoutes);

app.use("/api/settings", settingsRoutes);
app.use("/api/site-content", siteContentRoutes);
app.use("/api/page-content", pageContentRoutes);
app.use("/api/library", libraryRoutes);
app.use("/api/gallery", galleryRoutes);
app.use("/api/education", createCollectionRouter("education"));
app.use("/api/experience", createCollectionRouter("experience"));
app.use("/api/services", createCollectionRouter("services"));
app.use("/api/social-links", createCollectionRouter("social-links"));




/* =====================================================
   API 404
===================================================== */

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
    path: req.originalUrl,
  });
});

/* =====================================================
   FRONTEND
===================================================== */

const frontendDist = path.resolve(__dirname, "../../frontend/dist");
const frontendIndex = path.join(frontendDist, "index.html");

if (fs.existsSync(frontendIndex)) {
  app.use(express.static(frontendDist, { dotfiles: "deny" }));
  app.get("/{*path}", (req, res, next) => {
    if (!req.accepts("html")) {
      return next();
    }

    return res.sendFile(frontendIndex, (error) => {
      if (error) {
        next(error);
      }
    });
  });
} else {
  console.warn(`Frontend build not found at ${frontendDist}; serving API only.`);
}

/* =====================================================
   GLOBAL ERROR HANDLER
===================================================== */

app.use((err, req, res, next) => {
  console.error("SERVER ERROR:", err.message);

  res.status(err.status || 500).json({
    success: false,
    message: err.status && err.status < 500 ? err.message : "Internal server error",
  });
});

/* =====================================================
   START SERVER
===================================================== */

app.listen(PORT, () => {
  console.log("==========================================");
  console.log("       PORTFOLIO BACKEND SERVER");
  console.log("==========================================");
  console.log(`Server:   http://localhost:${PORT}`);
  console.log(`Frontend: ${CLIENT_URL}`);
  console.log("Database: SQLite");
  console.log("Status:   Running");
  console.log("==========================================");
});
