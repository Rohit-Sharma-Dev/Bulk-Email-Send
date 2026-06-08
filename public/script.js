/**
 * HR Email Blaster — Frontend Logic
 * Handles: email chip list, resume drag-drop, validation, API call, results rendering
 */

// ── DOM References ───────────────────────────────────────────────────────────
const form          = document.getElementById("emailForm");
const hrEmailInput  = document.getElementById("hrEmailInput");
const hrEmailError  = document.getElementById("hrEmailError");
const addEmailBtn   = document.getElementById("addEmailBtn");
const chipContainer = document.getElementById("chipContainer");
const emptyChipsMsg = document.getElementById("emptyChipsMsg");
const emailCounter  = document.getElementById("emailCounter");
const emailCountNum = document.getElementById("emailCountNum");

const dropZone       = document.getElementById("dropZone");
const resumeFileInput= document.getElementById("resumeFile");
const filePreview    = document.getElementById("filePreview");
const fileNameEl     = document.getElementById("fileName");
const fileSizeEl     = document.getElementById("fileSize");
const removeFileBtn  = document.getElementById("removeFileBtn");
const resumeError    = document.getElementById("resumeError");

const subjectInput  = document.getElementById("subject");
const messageInput  = document.getElementById("message");
const charCount     = document.getElementById("charCount");

const sendBtn    = document.getElementById("sendBtn");
const btnText    = sendBtn.querySelector(".btn-text");
const btnLoading = sendBtn.querySelector(".btn-loading");
const sendHint   = document.getElementById("sendHint");

const resultsPanel   = document.getElementById("resultsPanel");
const resultsSummary = document.getElementById("resultsSummary");
const resultsBody    = document.getElementById("resultsBody");
const sendMoreBtn    = document.getElementById("sendMoreBtn");

// ── State ────────────────────────────────────────────────────────────────────
let hrEmails   = [];   // array of validated email strings
let resumeFile = null; // File object or null

// ── Helpers ──────────────────────────────────────────────────────────────────
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function formatBytes(bytes) {
  if (bytes < 1024)            return bytes + " B";
  if (bytes < 1024 * 1024)    return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

// ── Email Chip Management ─────────────────────────────────────────────────────
function addEmail() {
  const value = hrEmailInput.value.trim().toLowerCase();
  hrEmailError.textContent = "";

  if (!value) {
    hrEmailError.textContent = "Please enter an email address.";
    return;
  }
  if (!isValidEmail(value)) {
    hrEmailError.textContent = "Please enter a valid email address.";
    return;
  }
  if (hrEmails.includes(value)) {
    hrEmailError.textContent = "This email is already added.";
    hrEmailInput.select();
    return;
  }

  hrEmails.push(value);
  hrEmailInput.value = "";
  hrEmailInput.focus();
  renderChips();
  updateSendButton();
}

function removeEmail(email) {
  hrEmails = hrEmails.filter((e) => e !== email);
  renderChips();
  updateSendButton();
}

function renderChips() {
  chipContainer.innerHTML = "";

  if (hrEmails.length === 0) {
    chipContainer.classList.remove("has-chips");
    chipContainer.appendChild(emptyChipsMsg);
    emailCounter.classList.add("hidden");
    return;
  }

  chipContainer.classList.add("has-chips");

  hrEmails.forEach((email) => {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.innerHTML = `
      <span>${email}</span>
      <button type="button" class="chip-remove" aria-label="Remove ${email}">✕</button>
    `;
    chip.querySelector(".chip-remove").addEventListener("click", () => removeEmail(email));
    chipContainer.appendChild(chip);
  });

  emailCountNum.textContent = hrEmails.length;
  emailCounter.classList.remove("hidden");
}

addEmailBtn.addEventListener("click", addEmail);

hrEmailInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); addEmail(); }
});

hrEmailInput.addEventListener("input", () => {
  if (hrEmailError.textContent) hrEmailError.textContent = "";
});

// ── Resume Upload ─────────────────────────────────────────────────────────────
const ALLOWED_MIME = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

function handleFileSelect(file) {
  resumeError.textContent = "";
  if (!file) return;

  if (!ALLOWED_MIME.includes(file.type)) {
    resumeError.textContent = "Only PDF, DOC, or DOCX files are allowed.";
    resumeFileInput.value = "";
    return;
  }

  if (file.size > MAX_SIZE) {
    resumeError.textContent = `File too large (${formatBytes(file.size)}). Maximum is 5 MB.`;
    resumeFileInput.value = "";
    return;
  }

  resumeFile = file;

  // Determine icon by type
  const iconMap = {
    "application/pdf": "📕",
    "application/msword": "📘",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "📘",
  };
  document.getElementById("fileTypeIcon").textContent = iconMap[file.type] || "📋";

  fileNameEl.textContent = file.name;
  fileSizeEl.textContent = formatBytes(file.size);
  filePreview.classList.remove("hidden");
  dropZone.style.display = "none";
}

resumeFileInput.addEventListener("change", (e) => handleFileSelect(e.target.files[0]));

// Drag and drop
dropZone.addEventListener("dragenter", (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); });
dropZone.addEventListener("dragover",  (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); });
dropZone.addEventListener("dragleave", ()  => dropZone.classList.remove("drag-over"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  handleFileSelect(e.dataTransfer.files[0]);
});

dropZone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); resumeFileInput.click(); }
});

removeFileBtn.addEventListener("click", () => {
  resumeFile = null;
  resumeFileInput.value = "";
  filePreview.classList.add("hidden");
  dropZone.style.display = "";
  resumeError.textContent = "";
});

// ── Character Count ───────────────────────────────────────────────────────────
messageInput.addEventListener("input", () => {
  charCount.textContent = `${messageInput.value.length} characters`;
});

// ── Send Button State ─────────────────────────────────────────────────────────
function updateSendButton() {
  const hasEmails = hrEmails.length > 0;
  sendBtn.disabled = !hasEmails;
  sendHint.textContent = hasEmails
    ? `✅ Ready to send to ${hrEmails.length} recipient(s)`
    : "Add at least one HR email to enable sending";
}

// ── Loading State ─────────────────────────────────────────────────────────────
function setLoading(isLoading) {
  sendBtn.disabled = isLoading;
  btnText.classList.toggle("hidden", isLoading);
  btnLoading.classList.toggle("hidden", !isLoading);
}

// ── Form Submit ───────────────────────────────────────────────────────────────
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Validate
  if (hrEmails.length === 0) {
    hrEmailError.textContent = "Please add at least one HR email.";
    document.getElementById("hrEmailInput").focus();
    return;
  }

  const subject = subjectInput.value.trim();
  const message = messageInput.value.trim();

  if (!subject) {
    subjectInput.focus();
    subjectInput.style.borderColor = "var(--error)";
    setTimeout(() => (subjectInput.style.borderColor = ""), 2000);
    return;
  }

  if (!message) {
    messageInput.focus();
    messageInput.style.borderColor = "var(--error)";
    setTimeout(() => (messageInput.style.borderColor = ""), 2000);
    return;
  }

  setLoading(true);
  resultsPanel.classList.add("hidden");

  try {
    const formData = new FormData();
    formData.append("hrEmails", JSON.stringify(hrEmails));
    formData.append("subject", subject);
    formData.append("message", message);
    if (resumeFile) {
      formData.append("resume", resumeFile, resumeFile.name);
    }

    const response = await fetch("/api/send-email", {
      method: "POST",
      body: formData,
      // ⚠️ Do NOT set Content-Type manually — browser sets it with the multipart boundary
    });

    const data = await response.json();
    renderResults(data);

  } catch (err) {
    renderResults({
      success: false,
      error: err.message || "Network error. Please check your connection and try again.",
    });
  } finally {
    setLoading(false);
  }
});

// ── Render Results ────────────────────────────────────────────────────────────
function renderResults(data) {
  resultsPanel.classList.remove("hidden");
  resultsBody.innerHTML = "";

  // Whole-request error (no per-email results)
  if (!data.results) {
    resultsSummary.innerHTML = `<span style="color:var(--error)">❌ ${data.error || "Something went wrong."}</span>`;
    resultsPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const successCount = data.results.filter((r) => r.success).length;
  const total        = data.results.length;

  resultsSummary.innerHTML = successCount === total
    ? `<span style="color:var(--success)">✅ All ${total} email(s) sent successfully!</span>`
    : `<span>${successCount} of ${total} email(s) sent — ${total - successCount} failed.</span>`;

  data.results.forEach((result, index) => {
    const tr = document.createElement("tr");
    tr.className = result.success ? "row-success" : "row-error";

    const detail = result.success
      ? "Delivered successfully"
      : (result.error || "Unknown error");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td style="word-break:break-all">${result.email}</td>
      <td>
        <span class="status-badge ${result.success ? "badge-success" : "badge-error"}">
          ${result.success ? "✅ Sent" : "❌ Failed"}
        </span>
      </td>
      <td class="result-detail">${detail}</td>
    `;
    resultsBody.appendChild(tr);
  });

  resultsPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ── Send More (Reset) ─────────────────────────────────────────────────────────
sendMoreBtn.addEventListener("click", () => {
  // Reset state
  hrEmails   = [];
  resumeFile = null;

  // Reset form
  form.reset();
  charCount.textContent = "0 characters";

  // Reset chip UI
  renderChips();

  // Reset file UI
  filePreview.classList.add("hidden");
  dropZone.style.display = "";
  resumeError.textContent = "";

  // Hide results
  resultsPanel.classList.add("hidden");

  // Reset button
  updateSendButton();

  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ── Init ──────────────────────────────────────────────────────────────────────
updateSendButton();
