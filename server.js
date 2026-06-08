/**
 * Express server for bulk HR follow-up emails via Gmail SMTP.
 * - Accepts multiple HR emails and sends each one SEPARATELY
 * - Supports resume attachment (PDF/DOC/DOCX, max 5 MB) via multer
 * - Returns per-email send results
 */

require("dotenv").config();

const express = require("express");
const cors    = require("cors");
const nodemailer = require("nodemailer");
const multer  = require("multer");
const path    = require("path");

const app  = express();
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Multer — memory storage, 5 MB cap, PDF/DOC/DOCX only
// ---------------------------------------------------------------------------
const ALLOWED_MIME = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOC, and DOCX files are allowed."));
    }
  },
});

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function createTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error("Missing GMAIL_USER or GMAIL_APP_PASSWORD in environment variables.");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

// ---------------------------------------------------------------------------
// POST /api/send-email
// Body: multipart/form-data
//   hrEmails  — JSON-stringified array of email strings
//   subject   — email subject (string)
//   message   — email body text (string)
//   resume    — optional file attachment
// ---------------------------------------------------------------------------
app.post(
  "/api/send-email",
  upload.single("resume"),
  async (req, res) => {
    try {
      const { hrEmails, subject, message } = req.body;

      // ── Parse email list ────────────────────────────────────────────────
      let emailList = [];
      try {
        emailList = JSON.parse(hrEmails);
      } catch {
        emailList = String(hrEmails)
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean);
      }

      if (!Array.isArray(emailList) || emailList.length === 0) {
        return res.status(400).json({
          success: false,
          error: "At least one HR email is required.",
        });
      }

      // ── Validate all emails ─────────────────────────────────────────────
      const invalid = emailList.filter((e) => !isValidEmail(e));
      if (invalid.length > 0) {
        return res.status(400).json({
          success: false,
          error: `Invalid email address(es): ${invalid.join(", ")}`,
        });
      }

      if (!subject || !String(subject).trim()) {
        return res.status(400).json({ success: false, error: "Subject is required." });
      }

      if (!message || !String(message).trim()) {
        return res.status(400).json({ success: false, error: "Message is required." });
      }

      const transporter = createTransporter();

      // ── Build attachments array ─────────────────────────────────────────
      const attachments = [];
      if (req.file) {
        attachments.push({
          filename:    req.file.originalname,
          content:     req.file.buffer,
          contentType: req.file.mimetype,
        });
      }

      // ── Send one email per HR — individually ────────────────────────────
      const results = [];

      for (const hrEmail of emailList) {
        try {
          const info = await transporter.sendMail({
            from:    `"Job Application" <${process.env.GMAIL_USER}>`,
            to:      hrEmail.trim(),
            subject: subject.trim(),
            text:    message.trim(),
            html:    `<p style="font-family:sans-serif;line-height:1.7">${message
              .trim()
              .replace(/\n/g, "<br>")}</p>`,
            attachments,
          });

          results.push({ email: hrEmail, success: true, messageId: info.messageId });
        } catch (err) {
          console.error(`Failed to send to ${hrEmail}:`, err.message);
          results.push({ email: hrEmail, success: false, error: err.message });
        }
      }

      // ── Summary ─────────────────────────────────────────────────────────
      const sentCount = results.filter((r) => r.success).length;

      return res.status(200).json({
        success: sentCount > 0,
        results,
        summary: `${sentCount} of ${results.length} email(s) sent successfully.`,
      });

    } catch (error) {
      console.error("Send email error:", error);

      // Multer file-size error
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          error: "Resume file exceeds the 5 MB limit.",
        });
      }

      // Friendly messages for common failures
      let userMessage = "Failed to send emails. Please try again.";
      if (error.message?.includes("Missing GMAIL")) {
        userMessage = "Server not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env";
      } else if (error.code === "EAUTH" || error.responseCode === 535) {
        userMessage = "Gmail authentication failed. Check your App Password in .env";
      } else if (error.code === "ECONNECTION" || error.code === "ETIMEDOUT") {
        userMessage = "Could not connect to Gmail. Check your internet connection.";
      } else if (error.message) {
        userMessage = error.message;
      }

      return res.status(500).json({ success: false, error: userMessage });
    }
  }
);

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`📧 Open http://localhost:${PORT} in your browser to send emails.`);
});
